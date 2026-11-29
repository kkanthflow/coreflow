import fs from 'fs';
import path from 'path';

function assert(condition: boolean, msg: string) {
  if (!condition) {
    console.error(`❌ FAILED: ${msg}`);
    process.exit(1);
  } else {
    console.log(`✅ PASSED: ${msg}`);
  }
}

console.log('🧪 Running Auvryn Branded CTA Buttons Verification Suite...\n');

const pricingPath = path.resolve(__dirname, '../web/src/pages/Pricing.tsx');
const landingPath = path.resolve(__dirname, '../web/src/pages/Landing.tsx');
const paymentsPath = path.resolve(__dirname, '../web/src/pages/Payments.tsx');

const pricing = fs.readFileSync(pricingPath, 'utf-8').replace(/\r\n/g, '\n');
const landing = fs.readFileSync(landingPath, 'utf-8').replace(/\r\n/g, '\n');
const payments = fs.readFileSync(paymentsPath, 'utf-8').replace(/\r\n/g, '\n');

// 1. Check Freelancer CTA
assert(
  pricing.includes('to="/register"') &&
  landing.includes('to="/register"'),
  'Sign-up CTAs on Pricing and Landing both lead to registration'
);

// 2. Check Plan Activation CTAs
assert(
  pricing.includes('handleSubscribe') &&
  pricing.includes('Upgrade to ') &&
  landing.includes('to="/pricing"'),
  'Plan upgrade CTAs are present on Pricing and Landing links to it'
);

// 3. Check Contact / Custom Development CTA
assert(
  pricing.includes('Contact our team') &&
  pricing.includes('setIsContactModalOpen(true)') &&
  landing.includes('to="/contact"'),
  'Custom development CTA opens ContactTeamModal; Landing links to Contact'
);

// 5. Check Removal of "Pay with Razorpay" / "Subscribe with Razorpay"
assert(
  !pricing.includes('Subscribe with Razorpay') &&
  !pricing.includes('Pay Once with Razorpay') &&
  !pricing.includes('Pay with Razorpay'),
  'All customer-facing "Pay with Razorpay" / "Subscribe with Razorpay" text eliminated'
);

// 6. Check Razorpay subscription integration preservation
assert(
  pricing.includes('openRazorpaySubscriptionCheckout') &&
  pricing.includes('handleSubscribe') &&
  pricing.includes('/subscriptions/create') &&
  pricing.includes('/subscriptions/verify'),
  'Razorpay checkout integration, plan passing, and payment verification fully preserved'
);

console.log('\n🎉 All Auvryn Branded CTA checks passed successfully!');
