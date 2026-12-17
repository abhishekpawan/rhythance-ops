import { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { AppHeader } from '../components/AppHeader';
import { useNavigate } from 'react-router-dom';
import { 
  User, 
  Mail, 
  UserCheck, 
  Clock, 
  Key,
  KeyRound
} from 'lucide-react';
import { UserRoleBadges } from '../components/dashboard/UserRoleBadges';
import '../styles/pages/userProfile.css';
import { formatDateTimeCanada } from '../utils/dateUtils';
import { useLanguage } from '../contexts/language/language-provider';

interface UserDetails {
  id: string;
  email: string;
  phone?: string;
  name: string;
  userType: string;
  emailVerified: boolean;
  phoneVerified: boolean;
  createdAt: string;
  lastSignIn?: string;
  emailConfirmedAt?: string;
}

export function UserProfile() {
  const { user } = useAuth();
  const { language, t } = useLanguage();
  const navigate = useNavigate();
  const [userDetails, setUserDetails] = useState<UserDetails | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    if (user) {
      const details: UserDetails = {
        id: user.id,
        email: user.email || '',
        phone: user.user_metadata?.phoneNumber || '',
        name: user.user_metadata?.name || '',
        userType: user.user_metadata?.user_type || 'jobseeker',
        // the stored confirmation (as the sign-in decides), not the metadata copy of it (inbox 150)
        emailVerified: !!user.email_confirmed_at,
        phoneVerified: user.user_metadata?.phone_verified || false,
        createdAt: user.created_at || '',
        lastSignIn: user.last_sign_in_at || '',
        emailConfirmedAt: user.email_confirmed_at || ''
      };
      
      setUserDetails(details);
      setIsLoading(false);
    }
  }, [user]);

  const formatDate = (dateString: string | undefined) => {
    if (!dateString) return t('profile.notAvailable');
    return formatDateTimeCanada(
      dateString,
      {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      },
      t('profile.invalidDate'),
      language === 'fr' ? 'fr-CA' : 'en-CA'
    );
  };


  if (isLoading) {
    return (
      <div className="user-profile-page">
        <AppHeader title={t('profile.title')} hideHamburgerMenu={false} />
        <div className="user-profile-container">
          <div className="profile-card loading">
            <div className="loading-skeleton header-skeleton"></div>
            <div className="loading-skeleton text-skeleton"></div>
            <div className="loading-skeleton text-skeleton"></div>
            <div className="loading-skeleton text-skeleton"></div>
          </div>
        </div>
      </div>
    );
  }

  if (!userDetails) {
    return (
      <div className="user-profile-page">
        <AppHeader title={t('profile.title')} hideHamburgerMenu={false} />
        <div className="user-profile-container">
          <div className="error-card">
            <h3>{t('profile.unableToLoad')}</h3>
            <p>{t('profile.refreshPrompt')}</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="user-profile-page">
      <AppHeader title={t('profile.title')} hideHamburgerMenu={false} />
      
      <div className="user-profile-container">
        <div className="profile-card">
          {/* Header Section */}
          <div className="profile-header">
            <div className="profile-avatar">
              <User size={32} />
            </div>
            <div className="profile-basic-info">
              <h1 className="profile-name">{userDetails.name}</h1>
              <UserRoleBadges />
            </div>
          </div>

          {/* Details Grid */}
          <div className="profile-details-grid">
            {/* Contact Information */}
            <div className="detail-section">
              <h3 className="section-title">
                <Mail size={18} />
                {t('profile.contactInformation')}
              </h3>
              
              <div className="detail-row">
                <label>{t('profile.emailAddress')}</label>
                <div className="detail-value">
                  <span>{userDetails.email}</span>
                  <div className="verification-status">
                    {userDetails.emailVerified ? (
                      <span className="verified">
                        <UserCheck size={14} />
                        {t('profile.verified')}
                      </span>
                    ) : (
                      <span className="pending">
                        <Clock size={14} />
                        {t('profile.pending')}
                      </span>
                    )}
                  </div>
                </div>
              </div>

              <div className="detail-row">
                <label>{t('profile.phoneNumber')}</label>
                <div className="detail-value">
                  <span>{userDetails.phone || t('profile.notProvided')}</span>
                  <div className="verification-status">
                    {userDetails.phoneVerified ? (
                      <span className="verified">
                        <UserCheck size={14} />
                        {t('profile.verified')}
                      </span>
                    ) : (
                      <span className="pending">
                        <Clock size={14} />
                        {t('profile.pending')}
                      </span>
                    )}
                  </div>
                </div>
              </div>
            </div>

            {/* Account Information */}
            <div className="detail-section">
              <h3 className="section-title">
                <Key size={18} />
                {t('profile.accountInformation')}
              </h3>

              <div className="detail-row">
                <label>{t('profile.assignedRoles')}</label>
                <div className="detail-value">
                  <UserRoleBadges />
                </div>
              </div>

              <div className="detail-row">
                <label>{t('profile.accountCreated')}</label>
                <div className="detail-value">
                  <span>{formatDate(userDetails.createdAt)}</span>
                </div>
              </div>

              <div className="detail-row">
                <label>{t('profile.emailConfirmed')}</label>
                <div className="detail-value">
                  <span>{formatDate(userDetails.emailConfirmedAt)}</span>
                </div>
              </div>

              <div className="detail-row">
                <label>{t('profile.lastSignIn')}</label>
                <div className="detail-value">
                  <span>{formatDate(userDetails.lastSignIn)}</span>
                </div>
              </div>
            </div>
          {/* Account Actions */}
          <div className="account-actions">
            <h3 className="section-title">
              <Key size={18} />
              {t('profile.accountActions')}
            </h3>
            <div className="action-buttons">
              <button
                className="button outline"
                onClick={() => navigate("/reset-password")}
              >
                <KeyRound size={16} className="icon" />
                {t('profile.resetPassword')}
              </button>
            </div>
          </div>
          </div>

        </div>
      </div>
    </div>
  );
} 