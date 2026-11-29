import { useState, type FormEvent } from 'react';
import { X, Send, CheckCircle2, AlertCircle, Building, User, Mail, Phone, Sparkles } from 'lucide-react';
import { supabase } from '../lib/supabase';

interface ContactTeamModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export default function ContactTeamModal({ isOpen, onClose }: ContactTeamModalProps) {
  const [companyName, setCompanyName] = useState('');
  const [contactPerson, setContactPerson] = useState('');
  const [businessEmail, setBusinessEmail] = useState('');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [preferredContactMethod, setPreferredContactMethod] = useState<'email' | 'phone' | 'video_call'>('email');
  const [projectDescription, setProjectDescription] = useState('');
  const [estimatedBudget, setEstimatedBudget] = useState('');

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successReference, setSuccessReference] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!companyName.trim() || !contactPerson.trim() || !businessEmail.trim() || !projectDescription.trim()) {
      setError('Please fill in all required fields.');
      return;
    }

    if (projectDescription.trim().length < 20) {
      setError('Please provide at least 20 characters in your project description.');
      return;
    }

    setLoading(true);

    try {
      const { data: sessionData } = await supabase.auth.getSession();
      const token = sessionData.session?.access_token;

      const apiUrl = import.meta.env.VITE_API_URL || 'http://localhost:3000/api';
      const response = await fetch(`${apiUrl}/contact/custom-development`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({
          companyName,
          contactPerson,
          businessEmail,
          phoneNumber: phoneNumber.trim() || undefined,
          preferredContactMethod,
          projectDescription,
          estimatedBudget: estimatedBudget || undefined,
        }),
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Failed to submit inquiry');
      }

      setSuccessReference(data.referenceId || 'SKV-' + Date.now().toString().slice(-6));
    } catch (err: any) {
      setError(err.message || 'An error occurred while submitting your inquiry.');
    } finally {
      setLoading(false);
    }
  };

  const handleResetAndClose = () => {
    setSuccessReference(null);
    setError(null);
    setCompanyName('');
    setContactPerson('');
    setBusinessEmail('');
    setPhoneNumber('');
    setProjectDescription('');
    setEstimatedBudget('');
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-scrim/65 dark:bg-scrim/80 backdrop-blur-sm animate- duration-200">
      <div className="bg-card-bg border border-divider rounded-2xl w-full max-w-2xl overflow-hidden shadow-2xl relative text-main">
        
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-divider bg-hover/40">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-accent/10 border border-accent/30 flex items-center justify-center text-accent">
              <Sparkles size={16} />
            </div>
            <div>
              <h2 className="text-sm font-semibold text-main tracking-tight">Contact Our Team — Custom Development</h2>
              <p className="text-2xs text-muted">Bespoke integrations, company-specific modules & custom infrastructure</p>
            </div>
          </div>
          <button
            onClick={handleResetAndClose}
            className="p-1.5 text-muted hover:text-main rounded-lg hover:bg-hover transition-colors"
          >
            <X size={18} />
          </button>
        </div>

        {/* Content */}
        {successReference ? (
          <div className="p-8 text-center space-y-4">
            <div className="w-14 h-14 rounded-full bg-success/10 border border-success/30 text-success flex items-center justify-center mx-auto">
              <CheckCircle2 size={32} />
            </div>
            <h3 className="text-xl font-semibold text-main">Inquiry Received</h3>
            <p className="text-xs text-muted max-w-md mx-auto leading-relaxed">
              Thank you for sharing your architecture requirements. The engineering team at{' '}
              <strong className="text-main font-semibold">Skavelon Technologies</strong> will review your specifications and reach out with a detailed feasibility proposal and quotation.
            </p>
            <div className="p-3 bg-hover/50 border border-divider rounded-lg inline-block text-xs tabular-nums text-main">
              Reference ID: <span className="text-accent font-semibold">{successReference}</span>
            </div>
            <div className="pt-4">
              <button
                onClick={handleResetAndClose}
                className="btn btn-primary"
              >
                Done
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="p-6 space-y-4 max-h-[80vh] overflow-y-auto">
            {error && (
              <div className="p-3 bg-danger/10 border border-danger/30 rounded-lg flex items-center gap-2.5 text-xs text-danger">
                <AlertCircle size={15} className="shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <div className="p-3 bg-hover/40 border border-divider rounded-lg text-2xs text-muted leading-relaxed">
              Custom development is separate from standard subscription plans. Our team will review your specifications, schedule an architectural discovery call, and provide a dedicated quotation.
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="contactteammodal-company-name" className="block text-2xs text-muted mb-1">
                  Company Name <span className="text-accent">*</span>
                </label>
                <div className="relative">
                  <Building size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
                  <input id="contactteammodal-company-name"
                    type="text"
                    required
                    placeholder="Acme Corporation"
                    value={companyName}
                    onChange={(e) => setCompanyName(e.target.value)}
                    className="w-full pl-9 pr-3 py-2 bg-app border border-divider rounded-lg text-xs text-main placeholder-muted/60 focus:outline-none focus:border-accent/60 transition-colors"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="contactteammodal-contact-person" className="block text-2xs text-muted mb-1">
                  Contact Person <span className="text-accent">*</span>
                </label>
                <div className="relative">
                  <User size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
                  <input id="contactteammodal-contact-person"
                    type="text"
                    required
                    placeholder="Alex Morgan"
                    value={contactPerson}
                    onChange={(e) => setContactPerson(e.target.value)}
                    className="w-full pl-9 pr-3 py-2 bg-app border border-divider rounded-lg text-xs text-main placeholder-muted/60 focus:outline-none focus:border-accent/60 transition-colors"
                  />
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="contactteammodal-business-email" className="block text-2xs text-muted mb-1">
                  Business Email <span className="text-accent">*</span>
                </label>
                <div className="relative">
                  <Mail size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
                  <input id="contactteammodal-business-email"
                    type="email"
                    required
                    placeholder="alex@acmecorp.com"
                    value={businessEmail}
                    onChange={(e) => setBusinessEmail(e.target.value)}
                    className="w-full pl-9 pr-3 py-2 bg-app border border-divider rounded-lg text-xs text-main placeholder-muted/60 focus:outline-none focus:border-accent/60 transition-colors"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="contactteammodal-phone-whatsapp-optional" className="block text-2xs text-muted mb-1">
                  Phone / WhatsApp (Optional)
                </label>
                <div className="relative">
                  <Phone size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
                  <input id="contactteammodal-phone-whatsapp-optional"
                    type="tel"
                    placeholder="+91 98765 43210"
                    value={phoneNumber}
                    onChange={(e) => setPhoneNumber(e.target.value)}
                    className="w-full pl-9 pr-3 py-2 bg-app border border-divider rounded-lg text-xs text-main placeholder-muted/60 focus:outline-none focus:border-accent/60 transition-colors"
                  />
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="contactteammodal-preferred-contact-method" className="block text-2xs text-muted mb-1">
                  Preferred Contact Method
                </label>
                <select id="contactteammodal-preferred-contact-method"
                  value={preferredContactMethod}
                  onChange={(e: any) => setPreferredContactMethod(e.target.value)}
                  className="w-full px-3 py-2 bg-app border border-divider rounded-lg text-xs text-main focus:outline-none focus:border-accent/60 transition-colors"
                >
                  <option value="email">Email Response</option>
                  <option value="phone">Direct Phone Call</option>
                  <option value="video_call">Live Video Consultation (Google Meet)</option>
                </select>
              </div>

              <div>
                <label htmlFor="contactteammodal-estimated-budget-scope-optional" className="block text-2xs text-muted mb-1">
                  Estimated Budget Scope (Optional)
                </label>
                <select id="contactteammodal-estimated-budget-scope-optional"
                  value={estimatedBudget}
                  onChange={(e) => setEstimatedBudget(e.target.value)}
                  className="w-full px-3 py-2 bg-app border border-divider rounded-lg text-xs text-main focus:outline-none focus:border-accent/60 transition-colors"
                >
                  <option value="">Select an estimated range</option>
                  <option value="₹25,000 – ₹75,000">₹25,000 – ₹75,000 (Small module / integration)</option>
                  <option value="₹75,000 – ₹2,50,000">₹75,000 – ₹2,50,000 (Custom system workflow)</option>
                  <option value="₹2,50,000+">₹2,50,000+ (Full enterprise deployment)</option>
                </select>
              </div>
            </div>

            <div>
              <label htmlFor="contactteammodal-requirements-project-description" className="block text-2xs text-muted mb-1">
                Requirements & Project Description <span className="text-accent">*</span>
              </label>
              <textarea id="contactteammodal-requirements-project-description"
                required
                rows={4}
                placeholder="Describe your workflows, security requirements, desired API integrations, team structure, or required deliverables..."
                value={projectDescription}
                onChange={(e) => setProjectDescription(e.target.value)}
                className="w-full px-3 py-2 bg-app border border-divider rounded-lg text-xs text-main placeholder-muted/60 focus:outline-none focus:border-accent/60 transition-colors"
              />
            </div>

            <div className="pt-3 border-t border-divider flex items-center justify-between">
              <span className="text-2xs tabular-nums text-muted">
                Reviewed by Skavelon Technologies Engineering
              </span>
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={handleResetAndClose}
                  className="px-4 py-2 text-xs tabular-nums text-muted hover:text-main transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={loading}
                  className="btn btn-primary"
                >
                  {loading ? (
                    <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  ) : (
                    <>
                      <Send size={13} />
                      <span>Submit Inquiry</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
