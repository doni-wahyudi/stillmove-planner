import { useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { useTheme } from '@/contexts/ThemeContext';
import { useLanguage } from '@/contexts/LanguageContext';
import { useToast } from '@/components/Toast/Toast';
import { SunIcon, MoonIcon } from '@/components/Icons/Icons';
import './AuthPage.css';

export function AuthPage() {
  const [activeTab, setActiveTab] = useState<'signin' | 'signup'>('signin');
  const [isLoading, setIsLoading] = useState(false);
  const { signIn, signUp } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const { language, toggleLanguage, t } = useLanguage();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [signInEmail, setSignInEmail] = useState('');
  const [signInPassword, setSignInPassword] = useState('');
  const [signInError, setSignInError] = useState('');

  const [signUpInvCode, setSignUpInvCode] = useState('');
  const [signUpEmail, setSignUpEmail] = useState('');
  const [signUpPassword, setSignUpPassword] = useState('');
  const [signUpConfirmPassword, setSignUpConfirmPassword] = useState('');
  const [signUpError, setSignUpError] = useState('');

  const handleSignIn = async (e: FormEvent) => {
    e.preventDefault();
    setSignInError('');

    if (!signInEmail.trim() || !signInPassword) {
      setSignInError('Please fill in all fields.');
      return;
    }

    setIsLoading(true);
    try {
      await signIn(signInEmail.trim(), signInPassword);
      showToast(t('auth.loginSuccess'), 'success');
      navigate('/dashboard');
    } catch (error: any) {
      setSignInError(error.message || t('auth.loginFailed'));
    } finally {
      setIsLoading(false);
    }
  };

  const handleSignUp = async (e: FormEvent) => {
    e.preventDefault();
    setSignUpError('');

    if (
      !signUpInvCode.trim() ||
      !signUpEmail.trim() ||
      !signUpPassword ||
      !signUpConfirmPassword
    ) {
      setSignUpError('Please fill in all fields.');
      return;
    }

    if (signUpPassword !== signUpConfirmPassword) {
      setSignUpError('Passwords do not match.');
      return;
    }

    if (signUpPassword.length < 6) {
      setSignUpError('Password must be at least 6 characters.');
      return;
    }

    setIsLoading(true);
    try {
      await signUp(signUpInvCode.trim(), signUpEmail.trim(), signUpPassword);
      showToast(
        'Account created. Check your email to confirm.',
        'success'
      );
      setActiveTab('signin');
    } catch (error: any) {
      setSignUpError(error.message);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <main className="auth-container" id="main-content">
      <div className="auth-top-controls">
        <button
          type="button"
          className="nav-lang-btn"
          onClick={toggleLanguage}
          aria-label={t('nav.toggleLanguage')}
        >
          {language === 'en' ? 'ID' : 'EN'}
        </button>
        <button
          type="button"
          className="nav-icon-btn"
          onClick={toggleTheme}
          aria-label={t('nav.toggleTheme')}
        >
          {theme === 'dark' ? <SunIcon size={17} /> : <MoonIcon size={17} />}
        </button>
      </div>

      <div className="auth-card">
        <div className="auth-header">
          <h1>Stillmove Planner</h1>
          <p>{t('auth.subtitle')}</p>
        </div>

        <div className="auth-tabs" role="tablist" aria-label="Authentication mode">
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'signin'}
            className={`auth-tab ${activeTab === 'signin' ? 'active' : ''}`}
            onClick={() => setActiveTab('signin')}
          >
            {t('auth.signIn')}
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'signup'}
            className={`auth-tab ${activeTab === 'signup' ? 'active' : ''}`}
            onClick={() => setActiveTab('signup')}
          >
            {t('auth.signUp')}
          </button>
        </div>

        {activeTab === 'signin' && (
          <form className="auth-form" onSubmit={handleSignIn} noValidate>
            <div className="form-group">
              <label htmlFor="signin-email">{t('auth.email')}</label>
              <input
                type="email"
                id="signin-email"
                placeholder="email@example.com"
                value={signInEmail}
                onChange={(e) => setSignInEmail(e.target.value)}
                className={signInError ? 'error' : ''}
                autoComplete="email"
              />
            </div>
            <div className="form-group">
              <label htmlFor="signin-password">{t('auth.password')}</label>
              <input
                type="password"
                id="signin-password"
                placeholder="Enter your password"
                value={signInPassword}
                onChange={(e) => setSignInPassword(e.target.value)}
                className={signInError ? 'error' : ''}
                autoComplete="current-password"
              />
            </div>
            {signInError && (
              <div className="error-message" role="alert">{signInError}</div>
            )}
            <button
              type="submit"
              className="btn-primary auth-submit-btn"
              disabled={isLoading}
            >
              {isLoading ? t('auth.signingIn') : t('auth.signIn')}
            </button>
          </form>
        )}

        {activeTab === 'signup' && (
          <form className="auth-form" onSubmit={handleSignUp} noValidate>
            <div className="form-group">
              <label htmlFor="signup-invitation">{t('auth.invitationCode')}</label>
              <input
                type="text"
                id="signup-invitation"
                placeholder="Enter invitation code"
                value={signUpInvCode}
                onChange={(e) => setSignUpInvCode(e.target.value)}
              />
            </div>
            <div className="form-group">
              <label htmlFor="signup-email">{t('auth.email')}</label>
              <input
                type="email"
                id="signup-email"
                placeholder="email@example.com"
                value={signUpEmail}
                onChange={(e) => setSignUpEmail(e.target.value)}
                autoComplete="email"
              />
            </div>
            <div className="form-group">
              <label htmlFor="signup-password">{t('auth.password')}</label>
              <input
                type="password"
                id="signup-password"
                placeholder="At least 6 characters"
                value={signUpPassword}
                onChange={(e) => setSignUpPassword(e.target.value)}
                autoComplete="new-password"
              />
            </div>
            <div className="form-group">
              <label htmlFor="signup-confirm">{t('auth.confirmPassword')}</label>
              <input
                type="password"
                id="signup-confirm"
                placeholder="Confirm your password"
                value={signUpConfirmPassword}
                onChange={(e) => setSignUpConfirmPassword(e.target.value)}
                autoComplete="new-password"
              />
            </div>
            {signUpError && (
              <div className="error-message" role="alert">{signUpError}</div>
            )}
            <button
              type="submit"
              className="btn-primary auth-submit-btn"
              disabled={isLoading}
            >
              {isLoading ? t('auth.creatingAccount') : t('auth.createAccount')}
            </button>
          </form>
        )}
      </div>
    </main>
  );
}

export default AuthPage;
