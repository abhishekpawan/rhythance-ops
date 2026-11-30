import { Router, Request, Response } from 'express';
import { authenticateToken, authorizeRoles } from '../middleware/auth.js';
import { sanitizeInputs } from '../middleware/security.js';
import { activityLogger } from '../middleware/activityLogger.js';
import { entityRecordsAccess, withoutSigningSecrets } from './consentEntityAccess.js';
import { employmentAgreementHtmlTemplate, employmentAgreementTextTemplate } from '../email-templates/employment-agreement-html.js';
import { PDFDocument, StandardFonts, rgb } from 'pdf-lib';
import { supabase } from '../services/consent.client.js';
import { listTemplates, createTemplate, deleteTemplate, listDocuments, listRecords, createRequest, resendRequest } from '../controllers/consent.controller.js';
import { requireSuperAdmin } from './consent.access.js';
import { requestMail, resendMail } from './consent.mail.js';
import { requestActivity, resendActivity } from './consent.activity.js';
import {
  generateConsentToken,
  decodeStoragePath,
  sanitizeFileBaseName,
  formatConsentDateForTemplate,
  parseAutofillFields,
  type ConsentAutofillFieldType,
  type NormalizedConsentAutofillField
} from '../services/consent.helpers.js';

const router = Router();

async function generateFilledConsentPdf(params: {
  templateFilePath: string;
  originalFileName: string;
  recordId: string;
  consentedName: string;
  completedAt: string;
  autofillFields: NormalizedConsentAutofillField[];
}): Promise<{ filePath: string; fileName: string }> {
  const {
    templateFilePath,
    originalFileName,
    recordId,
    consentedName,
    completedAt,
    autofillFields
  } = params;

  const decodedTemplatePath = decodeStoragePath(templateFilePath);

  const { data: sourceFile, error: downloadError } = await supabase.storage
    .from('consent-documents')
    .download(decodedTemplatePath);

  if (downloadError || !sourceFile) {
    throw new Error(`Failed to read template document: ${downloadError?.message || 'Unknown error'}`);
  }

  const templateBytes = new Uint8Array(await sourceFile.arrayBuffer());
  const pdfDoc = await PDFDocument.load(templateBytes);
  const pages = pdfDoc.getPages();
  const font = await pdfDoc.embedFont(StandardFonts.Helvetica);

  const autofillValues: Record<ConsentAutofillFieldType, string> = {
    consentedName: consentedName.trim(),
    consentDate: formatConsentDateForTemplate(completedAt)
  };

  autofillFields.forEach((field) => {
    const pageIndex = field.page - 1;
    const page = pages[pageIndex];

    if (!page) {
      throw new Error(`Template field "${field.fieldType}" references missing page ${field.page}.`);
    }

    const value = autofillValues[field.fieldType];
    if (!value) {
      return;
    }

    const { width, height } = page.getSize();
    const drawX = field.xPct * width;
    const drawY = height - (field.yPct * height);

    page.drawText(value, {
      x: drawX,
      y: drawY,
      size: field.size,
      font,
      color: rgb(0, 0, 0)
    });
  });

  const outputBytes = await pdfDoc.save();
  const safeBaseName = sanitizeFileBaseName(originalFileName);
  const outputFileName = `${safeBaseName}_consent_${recordId.slice(0, 8)}.pdf`;
  const outputPath = `filled-consents/${recordId}/${Date.now()}_${outputFileName}`;

  const { data: uploadedFile, error: uploadError } = await supabase.storage
    .from('consent-documents')
    .upload(outputPath, outputBytes, {
      contentType: 'application/pdf',
      upsert: false
    });

  if (uploadError) {
    throw new Error(`Failed to store generated consent PDF: ${uploadError.message}`);
  }

  return {
    filePath: uploadedFile?.path || outputPath,
    fileName: outputFileName
  };
}

/**
 * Get consent autofill templates
 * GET /api/consent/templates
 * @access Private (Admin, Recruiter)
 */
router.get('/templates',
  authenticateToken,
  authorizeRoles(['admin', 'recruiter']),
  listTemplates
);

/**
 * Create consent autofill template
 * POST /api/consent/templates
 * @access Private (Admin)
 */
router.post('/templates',
  authenticateToken,
  authorizeRoles(['admin']),
  sanitizeInputs,
  createTemplate
);

/**
 * Delete consent autofill template
 * DELETE /api/consent/templates/:templateId
 * @access Private (Admin)
 */
router.delete('/templates/:templateId',
  authenticateToken,
  authorizeRoles(['admin']),
  sanitizeInputs,
  deleteTemplate
);

/**
 * Get all consent documents with pagination and filtering
 * GET /api/consent/documents
 * @access Private (Admin, Recruiter)
 */
router.get('/documents',
  authenticateToken,
  authorizeRoles(['admin', 'recruiter']),
  // apiRateLimiter,
  listDocuments
);

/**
 * Get consent records for a specific document with pagination and filtering
 * GET /api/consent/records/:documentId
 * @access Private (Admin, Recruiter)
 */
router.get('/records/:documentId',
  authenticateToken,
  authorizeRoles(['admin', 'recruiter']),
  // apiRateLimiter,
  listRecords
);

/**
 * Create a new consent request
 * POST /api/consent/request
 * @access Private (Super Admin only)
 */
router.post('/request',
  authenticateToken,
  requireSuperAdmin,
  sanitizeInputs,
  requestMail,
  requestActivity,
  createRequest
);

/**
 * Resend consent emails
 * POST /api/consent/resend
 * @access Private (Admin, Recruiter)
 */
router.post('/resend',
  authenticateToken,
  authorizeRoles(['admin', 'recruiter']),
  sanitizeInputs,
  resendMail,
  resendActivity,
  resendRequest
);

/**
 * View consent document (Public endpoint)
 * GET /api/consent/view?token=<consent_token>
 * @access Public
 */
router.get('/view', // apiRateLimiter,
  async (req: Request, res: Response) => {
  try {
    const { token } = req.query as { token?: string };

    if (!token) {
      return res.status(400).json({ error: 'Consent token is required' });
    }

    // Find the consent record by token
    const { data: record, error: recordError } = await supabase
      .from('consent_records')
      .select(`
        *,
        consent_documents!inner(
          id,
          file_name,
          file_path,
          consent_mode,
          autofill_fields,
          template_id,
          version,
          created_at,
          is_active
        )
      `)
      .eq('consent_token', token)
      .single();

    if (recordError || !record) {
      return res.status(404).json({ error: 'Invalid or expired consent token' });
    }

    // Check if document is still active
    if (!record.consent_documents.is_active) {
      return res.status(400).json({ error: 'This consent document is no longer active' });
    }

    // Get entity details based on type
    let entityName = 'Unknown';
    let entityEmail = '';
    
    try {
      if (record.consentable_type === 'client') {
        const { data: client } = await supabase
          .from('clients')
          .select('company_name, email_address1')
          .eq('id', record.consentable_id)
          .single();
        
        if (client) {
          entityName = client.company_name;
          entityEmail = client.email_address1;
        }
      } else if (record.consentable_type === 'jobseeker_profile') {
        const { data: jobseeker } = await supabase
          .from('jobseeker_profiles')
          .select('first_name, last_name, email')
          .eq('id', record.consentable_id)
          .single();
        
        if (jobseeker) {
          entityName = `${jobseeker.first_name} ${jobseeker.last_name}`;
          entityEmail = jobseeker.email;
        }
      } else if (record.consentable_type === 'user') {
        const { data: userData } = await supabase.auth.admin.getUserById(record.consentable_id);
        if (userData?.user) {
          entityName = (userData.user.user_metadata as Record<string, unknown>)?.name as string || 'Unknown';
          entityEmail = userData.user.email || '';
        }
      }
    } catch (error) {
      console.error('Error fetching entity details:', error);
    }

    const shouldUseFilledDocument = record.status === 'completed' && !!record.filled_document_file_path;
    const viewFilePath = shouldUseFilledDocument
      ? record.filled_document_file_path
      : record.consent_documents.file_path;
    const viewFileName = shouldUseFilledDocument
      ? (record.filled_document_file_name || record.consent_documents.file_name)
      : record.consent_documents.file_name;

    return res.status(200).json({
      success: true,
      data: {
        recordId: record.id,
        status: record.status,
        completedAt: record.completed_at,
        consentedName: record.consented_name,
        document: {
          id: record.consent_documents.id,
          fileName: viewFileName,
          filePath: viewFilePath,
          templateFilePath: record.consent_documents.file_path,
          filledFilePath: record.filled_document_file_path,
          consentMode: record.consent_documents.consent_mode,
          autofillFields: record.consent_documents.autofill_fields,
          templateId: record.consent_documents.template_id,
          version: record.consent_documents.version,
          createdAt: record.consent_documents.created_at
        },
        entity: {
          name: entityName,
          email: entityEmail,
          type: record.consentable_type
        }
      }
    });
  } catch (error) {
    console.error('Unexpected error viewing consent:', error);
    return res.status(500).json({ error: 'An unexpected error occurred' });
  }
});

/**
 * Submit consent (Public endpoint)
 * POST /api/consent/submit
 * @access Public
 */
router.post('/submit', 
  // apiRateLimiter,
  sanitizeInputs,
  activityLogger({
    onSuccess: (req, res) => {
      const entityData = res.locals.entityData;
      const recordData = res.locals.recordData;
      
      return {
        actionType: 'user_consent_given',
        actionVerb: 'provided consent',
        primaryEntityType: recordData?.consentable_type === 'client' ? 'client' : 'jobseeker_profile',
        primaryEntityId: recordData?.consentable_id,
        primaryEntityName: entityData?.name || 'Unknown',
        secondaryEntityType: 'consent_document',
        secondaryEntityId: recordData?.document_id,
        secondaryEntityName: recordData?.document?.file_name || 'Unknown Document',
        displayMessage: `${entityData?.name || 'Unknown'} provided digital consent for "${recordData?.document?.file_name || 'Unknown Document'}"`,
        category: 'consent_management',
        priority: 'normal',
        metadata: {
          consentedName: req.body.consentedName,
          entityType: recordData?.consentable_type,
          documentVersion: recordData?.document?.version,
          ipAddress: (() => {
            const forwarded = req.headers['x-forwarded-for'];
            const realIP = req.headers['x-real-ip'];
            const cfConnectingIP = req.headers['cf-connecting-ip'];
            
            if (forwarded) {
              const forwardedArray = Array.isArray(forwarded) ? forwarded : forwarded.split(',');
              return forwardedArray[0].trim();
            }
            if (realIP) return Array.isArray(realIP) ? realIP[0] : realIP;
            if (cfConnectingIP) return Array.isArray(cfConnectingIP) ? cfConnectingIP[0] : cfConnectingIP;
            return req.ip || req.socket.remoteAddress || 'unknown';
          })()
        }
      };
    }
  }),
  async (req: Request, res: Response) => {
    try {
      const { token, consentedName } = req.body;

      if (!token || !consentedName) {
        return res.status(400).json({ error: 'Token and consented name are required' });
      }

      if (typeof consentedName !== 'string' || consentedName.trim().length < 2) {
        return res.status(400).json({ error: 'Please provide a valid full name' });
      }

      // Find the consent record by token
      const { data: record, error: recordError } = await supabase
        .from('consent_records')
        .select(`
          *,
          consent_documents!inner(
            id,
            file_name,
            file_path,
            consent_mode,
            autofill_fields,
            template_id,
            version,
            created_at,
            is_active
          )
        `)
        .eq('consent_token', token)
        .single();

      if (recordError || !record) {
        return res.status(404).json({ error: 'Invalid or expired consent token' });
      }

      // Check if document is still active
      if (!record.consent_documents.is_active) {
        return res.status(400).json({ error: 'This consent document is no longer active' });
      }

      // Check if consent already provided
      if (record.status === 'completed') {
        return res.status(400).json({ 
          error: 'Consent has already been provided for this document',
          alreadyCompleted: true
        });
      }

      // Get entity details for activity logging
      let entityName = 'Unknown';
      let entityEmail = '';
      
      try {
        if (record.consentable_type === 'client') {
          const { data: client } = await supabase
            .from('clients')
            .select('company_name, email_address1')
            .eq('id', record.consentable_id)
            .single();
          
          if (client) {
            entityName = client.company_name;
            entityEmail = client.email_address1;
          }
        } else if (record.consentable_type === 'jobseeker_profile') {
          const { data: jobseeker } = await supabase
            .from('jobseeker_profiles')
            .select('first_name, last_name, email')
            .eq('id', record.consentable_id)
            .single();
          
          if (jobseeker) {
            entityName = `${jobseeker.first_name} ${jobseeker.last_name}`;
            entityEmail = jobseeker.email;
          }
        } else if (record.consentable_type === 'user') {
          const { data: userData } = await supabase.auth.admin.getUserById(record.consentable_id);
          if (userData?.user) {
            entityName = (userData.user.user_metadata as Record<string, unknown>)?.name as string || 'Unknown';
            entityEmail = userData.user.email || '';
          }
        }
      } catch (error) {
        console.error('Error fetching entity details:', error);
      }

      // Get client IP address with fallbacks
      const getClientIP = (req: Request): string => {
        // Check various headers for real IP (in order of preference)
        const forwarded = req.headers['x-forwarded-for'];
        const realIP = req.headers['x-real-ip'];
        const cfConnectingIP = req.headers['cf-connecting-ip']; // Cloudflare
        
        if (forwarded) {
          // x-forwarded-for can contain multiple IPs, get the first one
          const forwardedArray = Array.isArray(forwarded) ? forwarded : forwarded.split(',');
          return forwardedArray[0].trim();
        }
        
        if (realIP) {
          return Array.isArray(realIP) ? realIP[0] : realIP;
        }
        
        if (cfConnectingIP) {
          return Array.isArray(cfConnectingIP) ? cfConnectingIP[0] : cfConnectingIP;
        }
        
        // Fallback to Express req.ip (works with trust proxy)
        return req.ip || req.socket.remoteAddress || 'unknown';
      };

      const clientIP = getClientIP(req);
      const completedAt = new Date().toISOString();
      let filledDocumentFilePath: string | null = null;
      let filledDocumentFileName: string | null = null;

      if (record.consent_documents.consent_mode === 'autofill') {
        let autofillFields: NormalizedConsentAutofillField[];

        try {
          autofillFields = parseAutofillFields(record.consent_documents.autofill_fields);
        } catch (error) {
          console.error('Invalid template field setup on consent document:', error);
          return res.status(500).json({
            error: 'Consent template setup is invalid. Please contact the recruiter.'
          });
        }

        try {
          const generatedPdf = await generateFilledConsentPdf({
            templateFilePath: record.consent_documents.file_path,
            originalFileName: record.consent_documents.file_name,
            recordId: record.id,
            consentedName: consentedName.trim(),
            completedAt,
            autofillFields
          });

          filledDocumentFilePath = generatedPdf.filePath;
          filledDocumentFileName = generatedPdf.fileName;
        } catch (error) {
          console.error('Failed to generate recipient-specific consent PDF:', error);
          return res.status(500).json({
            error: 'Failed to generate the completed consent document'
          });
        }
      }

      const updatePayload: Record<string, unknown> = {
        status: 'completed',
        completed_at: completedAt,
        consented_name: consentedName.trim(),
        ip_address: clientIP,
        filled_document_file_path: filledDocumentFilePath,
        filled_document_file_name: filledDocumentFileName
      };

      // Update the consent record
      const { data: updatedRecord, error: updateError } = await supabase
        .from('consent_records')
        .update(updatePayload)
        .eq('id', record.id)
        .select()
        .single();

      if (updateError) {
        console.error('Error updating consent record:', updateError);
        return res.status(500).json({ error: 'Failed to record consent' });
      }

      // If this is a jobseeker onboarding consent, update user_metadata
      if (record.is_jobseeker_onboarding && record.consentable_type === 'user') {
        try {
          const { data: userData } = await supabase.auth.admin.getUserById(record.consentable_id);
          if (userData?.user) {
            const existingMeta = userData.user.user_metadata || {};
            await supabase.auth.admin.updateUserById(record.consentable_id, {
              user_metadata: {
                ...existingMeta,
                employment_agreement_signed: true
              }
            });
          }
        } catch (metaError) {
          console.error('Error updating employment_agreement_signed in user_metadata:', metaError);
          // Don't fail the consent submission for this
        }
      }

      // Store data for activity logging
      res.locals.entityData = { name: entityName, email: entityEmail };
      res.locals.recordData = {
        ...record,
        document: record.consent_documents
      };

      return res.status(200).json({
        success: true,
        message: 'Consent recorded successfully',
        data: {
          recordId: updatedRecord.id,
          completedAt: updatedRecord.completed_at,
          consentedName: updatedRecord.consented_name,
          consentMode: record.consent_documents.consent_mode,
          templateId: record.consent_documents.template_id,
          filledDocument: filledDocumentFilePath ? {
            filePath: filledDocumentFilePath,
            fileName: filledDocumentFileName
          } : null
        }
      });
    } catch (error) {
      console.error('Unexpected error submitting consent:', error);
      return res.status(500).json({ error: 'An unexpected error occurred' });
    }
  }
);

// Get consent records by consentable_id (for jobseeker profile or client view)
router.get(
  '/entity-records/:consentableId',
  authenticateToken,
  async (req: Request, res: Response) => {
    try {
      const { consentableId } = req.params;
      const { 
        page = 1, 
        limit = 10, 
        search = '', 
        statusFilter = '', 
        consentableType = 'jobseeker_profile' 
      } = req.query;
      const access = await entityRecordsAccess(supabase, req.user, consentableId, consentableType);
      if (access === 'denied') return res.status(403).json({ success: false, message: 'Access denied' });
      const offset = (Number(page) - 1) * Number(limit);
      // Build the base query with JOIN to get document details
      let query = supabase
        .from('consent_records')
        .select(`
          *,
          consent_documents!inner (
            id,
            file_name,
            file_path,
            consent_mode,
            autofill_fields,
            template_id,
            uploaded_by,
            created_at,
            updated_at,
            version,
            is_active
          )
        `)
        .eq('consentable_id', consentableId)
        .eq('consentable_type', consentableType);

      // Apply filters
      if (statusFilter) {
        query = query.eq('status', statusFilter);
      }

      if (search) {
        query = query.or(`consent_documents.file_name.ilike.%${search}%,consented_name.ilike.%${search}%`);
      }

      // Get total count for pagination
      const { count: totalCount } = await supabase
        .from('consent_records')
        .select('*', { count: 'exact', head: true })
        .eq('consentable_id', consentableId)
        .eq('consentable_type', consentableType);

      // Get paginated results
      const { data: records, error } = await query
        .order('sent_at', { ascending: false })
        .range(offset, offset + Number(limit) - 1);

      if (error) {
        console.error('Error fetching consent records:', error);
        return res.status(500).json({
          success: false,
          message: 'Failed to fetch consent records',
          error: error.message
        });
      }

      const totalPages = Math.ceil((totalCount || 0) / Number(limit));
      res.json({
        success: true,
        records: access === 'own' ? withoutSigningSecrets(records || []) : records || [],
        pagination: {
          page: Number(page),
          limit: Number(limit),
          total: totalCount || 0,
          totalPages,
          hasNextPage: Number(page) < totalPages,
          hasPrevPage: Number(page) > 1
        }
      });

    } catch (error) {
      console.error('Error in consent records endpoint:', error);
      res.status(500).json({
        success: false,
        message: 'Internal server error',
        error: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  }
);

// Removed /clients and /jobseekers endpoints - now using existing client and jobseeker APIs

/**
 * Get or create jobseeker onboarding consent (employment agreement)
 * GET /api/consent/jobseeker-onboarding-consent
 * @access Authenticated jobseekers only
 */
router.get('/jobseeker-onboarding-consent',
  authenticateToken,
  async (req: Request, res: Response) => {
    try {
      const userId = req.user?.id;
      if (!userId) {
        return res.status(401).json({ error: 'Authentication required' });
      }

      const userType = (req.user?.user_metadata as Record<string, unknown> | undefined)?.user_type;
      if (userType !== 'jobseeker') {
        return res.status(403).json({ error: 'Only jobseekers can access this endpoint' });
      }

      // 1. Find the employmentAgreement template
      const { data: template, error: templateError } = await supabase
        .from('consent_document_templates')
        .select('*')
        .eq('template_name', 'employmentAgreement')
        .eq('is_active', true)
        .single();

      if (templateError || !template) {
        console.error('Employment agreement template not found:', templateError);
        return res.status(404).json({
          error: 'Employment agreement template not configured. Please contact your administrator.'
        });
      }

      // 2. Find or create the shared onboarding consent_documents row
      let { data: consentDoc, error: docError } = await supabase
        .from('consent_documents')
        .select('*')
        .eq('is_jobseeker_onboarding', true)
        .eq('template_id', template.id)
        .eq('is_active', true)
        .single();

      if (docError || !consentDoc) {
        // Create the shared onboarding document
        const { data: newDoc, error: createDocError } = await supabase
          .from('consent_documents')
          .insert({
            file_name: template.file_name,
            file_path: template.file_path,
            consent_mode: 'autofill',
            autofill_fields: template.field_mappings,
            template_id: template.id,
            uploaded_by: userId,
            is_jobseeker_onboarding: true,
            is_active: true,
            version: 1
          })
          .select()
          .single();

        if (createDocError || !newDoc) {
          console.error('Error creating onboarding consent document:', createDocError);
          return res.status(500).json({ error: 'Failed to initialize employment agreement' });
        }
        consentDoc = newDoc;
      }

      // 3. Find existing consent_records for this user
      let { data: consentRecord, error: recordError } = await supabase
        .from('consent_records')
        .select('*')
        .eq('consentable_id', userId)
        .eq('consentable_type', 'user')
        .eq('document_id', consentDoc.id)
        .eq('is_jobseeker_onboarding', true)
        .single();

      if (recordError || !consentRecord) {
        // Create consent record for this user
        const consentToken = generateConsentToken();
        const { data: newRecord, error: createRecordError } = await supabase
          .from('consent_records')
          .insert({
            document_id: consentDoc.id,
            consentable_id: userId,
            consentable_type: 'user',
            status: 'pending',
            consent_token: consentToken,
            is_jobseeker_onboarding: true,
            sent_at: new Date().toISOString()
          })
          .select()
          .single();

        if (createRecordError || !newRecord) {
          console.error('Error creating onboarding consent record:', createRecordError);
          return res.status(500).json({ error: 'Failed to create employment agreement record' });
        }
        consentRecord = newRecord;

        // Send employment agreement email to the jobseeker
        try {
          const clientURL = process.env.CLIENT_URL || 'http://localhost:5173';
          const userName = (req.user?.user_metadata as Record<string, unknown>)?.name as string || 'there';
          const userEmail = req.user?.email;

          if (userEmail) {
            const consentUrl = `${clientURL}/consent?token=${consentToken}`;
            const loginUrl = `${clientURL}/login`;

            const htmlContent = employmentAgreementHtmlTemplate({
              recipientName: userName,
              consentUrl,
              loginUrl
            });
            const textContent = employmentAgreementTextTemplate({
              recipientName: userName,
              consentUrl,
              loginUrl
            });

            const sgMail = (await import('@sendgrid/mail')).default;
            const { getNoReplyFromEmail } = await import('../middleware/emailNotifier.js');
            const fromEmail = getNoReplyFromEmail();

            await sgMail.send({
              to: userEmail,
              from: fromEmail,
              subject: 'Action Required: Sign Your Employment Agreement',
              html: htmlContent,
              text: textContent
            });
          }
        } catch (emailError) {
          // Don't fail the endpoint if email fails
          console.error('Error sending employment agreement email:', emailError);
        }
      }

      return res.status(200).json({
        success: true,
        data: {
          status: consentRecord.status,
          token: consentRecord.consent_token,
          completedAt: consentRecord.completed_at,
          consentedName: consentRecord.consented_name,
          document: {
            id: consentDoc.id,
            fileName: consentDoc.file_name,
            filePath: consentDoc.file_path,
            consentMode: consentDoc.consent_mode,
            version: consentDoc.version,
            createdAt: consentDoc.created_at
          }
        }
      });
    } catch (error) {
      console.error('Error in jobseeker onboarding consent endpoint:', error);
      return res.status(500).json({ error: 'An unexpected error occurred' });
    }
  }
);

export default router;
