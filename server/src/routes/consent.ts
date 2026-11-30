import { Router, Request, Response } from 'express';
import { authenticateToken, authorizeRoles } from '../middleware/auth.js';
import { sanitizeInputs } from '../middleware/security.js';
import { entityRecordsAccess, withoutSigningSecrets } from './consentEntityAccess.js';
import { employmentAgreementHtmlTemplate, employmentAgreementTextTemplate } from '../email-templates/employment-agreement-html.js';
import { supabase } from '../services/consent.client.js';
import { listTemplates, createTemplate, deleteTemplate, listDocuments, listRecords, createRequest, resendRequest, viewConsent, submitConsent } from '../controllers/consent.controller.js';
import { requireSuperAdmin } from './consent.access.js';
import { requestMail, resendMail } from './consent.mail.js';
import { requestActivity, resendActivity, submitActivity } from './consent.activity.js';
import { generateConsentToken } from '../services/consent.helpers.js';

const router = Router();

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
  viewConsent
);

/**
 * Submit consent (Public endpoint)
 * POST /api/consent/submit
 * @access Public
 */
router.post('/submit', 
  // apiRateLimiter,
  sanitizeInputs,
  submitActivity,
  submitConsent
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
