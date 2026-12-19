// src/features/guidedDraft/templates/career.ts
import { DraftTemplate, Q } from './base';

const CATEGORY: DraftTemplate['categoryBn'] = 'চাকরি/ক্যারিয়ার';

export const CAREER_TEMPLATES: DraftTemplate[] = [
  // 1) Job application email
  {
    id: 'career-job-application-email',
    titleBn: 'চাকরির আবেদন (ইমেইল)',
    categoryBn: CATEGORY,
    descriptionBn: 'চাকরির জন্য আবেদন ইমেইল লিখুন।',
    defaultDocType: 'official',
    defaultTone: 'formal',
    defaultStyle: 'none',
    outputFormat: 'email',
    questions: [
      { key: 'position', labelBn: 'পদের নাম', inputType: 'text', required: true, placeholderBn: 'উদাহরণ: Sales Executive' },
      { key: 'company', labelBn: 'প্রতিষ্ঠান/কোম্পানি (ঐচ্ছিক)', inputType: 'text', required: false, placeholderBn: 'উদাহরণ: XYZ Ltd.' },
      { key: 'source', labelBn: 'কোথায় বিজ্ঞপ্তি দেখেছেন (ঐচ্ছিক)', inputType: 'text', required: false, placeholderBn: 'উদাহরণ: ওয়েবসাইট/LinkedIn' },

      { key: 'emailTo', labelBn: 'প্রাপকের ইমেইল/বিভাগ (ঐচ্ছিক)', inputType: 'text', required: false, placeholderBn: 'উদাহরণ: HR Department / hr@company.com' },
      { key: 'emailSubject', labelBn: 'ইমেইলের বিষয় (ঐচ্ছিক)', inputType: 'text', required: false, placeholderBn: 'উদাহরণ: Job Application for Sales Executive' },

      ...Q.senderBlock,

      { key: 'keySkills', labelBn: 'প্রাসঙ্গিক দক্ষতা (২–৫টি)', inputType: 'textarea', required: true, placeholderBn: 'উদাহরণ: MS Excel, Communication, Customer handling' },
      { key: 'experience', labelBn: 'অভিজ্ঞতা (ঐচ্ছিক)', inputType: 'text', required: false, placeholderBn: 'উদাহরণ: ২ বছর' },
      { key: 'attachments', labelBn: 'সংযুক্তি (ঐচ্ছিক)', inputType: 'text', required: false, placeholderBn: 'উদাহরণ: CV/Resume' },
    ],
  },

  // 2) Cover letter
  {
    id: 'career-cover-letter',
    titleBn: 'কভার লেটার (Cover Letter)',
    categoryBn: CATEGORY,
    descriptionBn: 'চাকরির জন্য কভার লেটার তৈরি করুন।',
    defaultDocType: 'official',
    defaultTone: 'formal',
    defaultStyle: 'none',
    outputFormat: 'letter',
    questions: [
      { key: 'position', labelBn: 'পদের নাম', inputType: 'text', required: true, placeholderBn: 'উদাহরণ: Marketing Officer' },
      { key: 'company', labelBn: 'কোম্পানি/প্রতিষ্ঠান (ঐচ্ছিক)', inputType: 'text', required: false, placeholderBn: 'উদাহরণ: ABC Company' },

      ...Q.senderBlock,

      { key: 'whyMe', labelBn: 'আপনি কেন উপযুক্ত (সংক্ষেপে)', inputType: 'textarea', required: true, placeholderBn: '২–৫ লাইনে লিখুন' },
      { key: 'achievements', labelBn: 'উল্লেখযোগ্য অর্জন (ঐচ্ছিক)', inputType: 'textarea', required: false, placeholderBn: 'সংক্ষেপে' },
      { key: 'portfolio', labelBn: 'পোর্টফোলিও/লিঙ্ক (ঐচ্ছিক)', inputType: 'text', required: false, placeholderBn: 'উদাহরণ: https://...' },
    ],
  },

  // 3) Interview follow-up email
  {
    id: 'career-interview-followup-email',
    titleBn: 'ইন্টারভিউ ফলো‑আপ ইমেইল',
    categoryBn: CATEGORY,
    descriptionBn: 'ইন্টারভিউর পরে ধন্যবাদ/ফলো‑আপ ইমেইল লিখুন।',
    defaultDocType: 'official',
    defaultTone: 'formal',
    defaultStyle: 'none',
    outputFormat: 'email',
    questions: [
      { key: 'position', labelBn: 'পদের নাম', inputType: 'text', required: true, placeholderBn: 'উদাহরণ: UI/UX Designer' },
      { key: 'company', labelBn: 'কোম্পানি/প্রতিষ্ঠান (ঐচ্ছিক)', inputType: 'text', required: false, placeholderBn: 'উদাহরণ: XYZ Ltd.' },

      { key: 'interviewDate', labelBn: 'ইন্টারভিউর তারিখ (ঐচ্ছিক)', inputType: 'date', required: false },
      { key: 'interviewer', labelBn: 'ইন্টারভিউয়ার/টিম (ঐচ্ছিক)', inputType: 'text', required: false, placeholderBn: 'উদাহরণ: HR Team' },

      { key: 'emailTo', labelBn: 'প্রাপকের ইমেইল/বিভাগ (ঐচ্ছিক)', inputType: 'text', required: false, placeholderBn: 'উদাহরণ: hr@company.com' },
      { key: 'emailSubject', labelBn: 'ইমেইলের বিষয় (ঐচ্ছিক)', inputType: 'text', required: false, placeholderBn: 'উদাহরণ: Thank you for the interview' },

      ...Q.senderBlock,

      { key: 'followupMessage', labelBn: 'আপনার বার্তা (ধন্যবাদ/আগ্রহ)', inputType: 'textarea', required: true, placeholderBn: 'আপনার আগ্রহ ও ধন্যবাদ প্রকাশ করুন' },
    ],
  },

  // 4) Offer Acceptance / Joining Letter
  {
    id: 'career-offer-acceptance',
    titleBn: 'জয়েনিং/অফার অ্যাকসেপ্টেন্স লেটার',
    categoryBn: CATEGORY,
    descriptionBn: 'চাকরির অফার গ্রহণ করে জয়েনিং লেটার বা ইমেইল লিখুন।',
    defaultDocType: 'official',
    defaultTone: 'formal',
    defaultStyle: 'none',
    outputFormat: 'letter',
    questions: [
      ...Q.recipientBlock,
      ...Q.senderBlock,
      { key: 'position', labelBn: 'পদের নাম', inputType: 'text', required: true, placeholderBn: 'উদাহরণ: Accounts Officer' },
      { key: 'joiningDate', labelBn: 'যোগদানের তারিখ', inputType: 'date', required: true },
      { key: 'offerDate', labelBn: 'অফার/চিঠির তারিখ (ঐচ্ছিক)', inputType: 'date', required: false },
    ],
  },

  // 5) Experience Certificate Request
  {
    id: 'career-experience-certificate-request',
    titleBn: 'এক্সপেরিয়েন্স সার্টিফিকেট চাওয়া',
    categoryBn: CATEGORY,
    descriptionBn: 'বর্তমান বা প্রাক্তন কর্মস্থল থেকে অভিজ্ঞতা সনদের জন্য আবেদন।',
    defaultDocType: 'official',
    defaultTone: 'formal',
    defaultStyle: 'none',
    outputFormat: 'letter',
    questions: [
      ...Q.recipientBlock,
      ...Q.senderBlock,
      { key: 'designation', labelBn: 'পদবি (ঐচ্ছিক)', inputType: 'text', required: false, placeholderBn: 'উদাহরণ: Sales Officer' },
      { key: 'duration', labelBn: 'কাজের সময়কাল', inputType: 'text', required: true, placeholderBn: 'উদাহরণ: জানু ২০২২ - ডিসে ২০২৩' },
      { key: 'employeeId', labelBn: 'কর্মী আইডি (ঐচ্ছিক)', inputType: 'text', required: false, placeholderBn: 'উদাহরণ: E-1023' },
    ],
  },

  // 6) Relieving Letter Request
  {
    id: 'career-relieving-letter-request',
    titleBn: 'রিলিভিং চাওয়া',
    categoryBn: CATEGORY,
    descriptionBn: 'চাকরি ছাড়ার সময় অফিসিয়াল রিলিজ বা রিলিভিং লেটারের জন্য আবেদন।',
    defaultDocType: 'official',
    defaultTone: 'formal',
    defaultStyle: 'none',
    outputFormat: 'letter',
    questions: [
      ...Q.recipientBlock,
      ...Q.senderBlock,
      { key: 'lastWorkingDay', labelBn: 'শেষ কর্মদিবস', inputType: 'date', required: true },
      { key: 'resignationDate', labelBn: 'পদত্যাগপত্র জমা দেওয়ার তারিখ (ঐচ্ছিক)', inputType: 'date', required: false },
    ],
  },

  // 7) Increment Request
  {
    id: 'career-increment-request',
    titleBn: 'ইনক্রিমেন্ট রিকোয়েস্ট',
    categoryBn: CATEGORY,
    descriptionBn: 'বেতন বৃদ্ধির জন্য মার্জিত ও পেশাদার অনুরোধ।',
    defaultDocType: 'official',
    defaultTone: 'formal',
    defaultStyle: 'none',
    outputFormat: 'letter',
    questions: [
      ...Q.recipientBlock,
      ...Q.senderBlock,
      { key: 'currentSalary', labelBn: 'বর্তমান বেতন (ঐচ্ছিক)', inputType: 'text', required: false, placeholderBn: 'উদাহরণ: ৩০,০০০ টাকা' },
      { key: 'desiredIncrement', labelBn: 'কাঙ্ক্ষিত বৃদ্ধি (ঐচ্ছিক)', inputType: 'text', required: false, placeholderBn: 'উদাহরণ: ১০%' },
      { key: 'reason', labelBn: 'কেন ইনক্রিমেন্ট চাচ্ছেন (সংক্ষেপে)', inputType: 'textarea', required: true, placeholderBn: 'কাজের দায়িত্ব/ফলাফল/অবদান উল্লেখ করুন' },
    ],
  },

  // 8) Promotion Request (NEW)
  {
    id: 'career-promotion-request',
    titleBn: 'প্রমোশন রিকোয়েস্ট',
    categoryBn: CATEGORY,
    descriptionBn: 'পদোন্নতির জন্য ভদ্র ও পেশাদার অনুরোধপত্র।',
    defaultDocType: 'official',
    defaultTone: 'formal',
    defaultStyle: 'none',
    outputFormat: 'letter',
    questions: [
      ...Q.recipientBlock,
      ...Q.senderBlock,
      { key: 'targetPosition', labelBn: 'কোন পদে প্রমোশন চান', inputType: 'text', required: true, placeholderBn: 'উদাহরণ: Senior Executive' },
      { key: 'reason', labelBn: 'কেন প্রমোশন চাচ্ছেন (সংক্ষেপে)', inputType: 'textarea', required: true, placeholderBn: 'দায়িত্ব/ফলাফল/অবদান উল্লেখ করুন' },
      { key: 'achievements', labelBn: 'উল্লেখযোগ্য অর্জন (ঐচ্ছিক)', inputType: 'textarea', required: false, placeholderBn: 'সংক্ষেপে' },
    ],
  },

  // 9) Resignation Letter (Career Category)
  {
    id: 'career-resignation-letter',
    titleBn: 'পদত্যাগপত্র (Resignation)',
    categoryBn: CATEGORY,
    descriptionBn: 'চাকরি থেকে ইস্তফা দেওয়ার জন্য ফরমাল পদত্যাগপত্র।',
    defaultDocType: 'official',
    defaultTone: 'formal',
    defaultStyle: 'none',
    outputFormat: 'letter',
    questions: [
      ...Q.recipientBlock,
      ...Q.senderBlock,
      { key: 'noticePeriod', labelBn: 'নোটিশ পিরিয়ড (ঐচ্ছিক)', inputType: 'text', required: false, placeholderBn: 'উদাহরণ: ৩০ দিন' },
      { key: 'lastDate', labelBn: 'চাকরির শেষ দিন (ঐচ্ছিক)', inputType: 'date', required: false },
      { key: 'reason', labelBn: 'পদত্যাগের কারণ (ঐচ্ছিক)', inputType: 'textarea', required: false, placeholderBn: 'ইচ্ছা করলে সংক্ষেপে লিখুন' },
      { key: 'handover', labelBn: 'হ্যান্ডওভার/সহযোগিতা (ঐচ্ছিক)', inputType: 'textarea', required: false, placeholderBn: 'কাজ হস্তান্তর বিষয়ে সংক্ষেপে' },
    ],
  },

  // 10) ATS-Friendly Resume (Report format)
  {
    id: 'career-ats-resume',
    titleBn: 'ATS-বান্ধব রিজিউমে',
    categoryBn: CATEGORY,
    descriptionBn: 'সফটওয়্যার বা ATS সিস্টেমে সহজে পার্স হওয়ার মতো একটি রিজিউমে ফরম্যাট।',
    defaultDocType: 'official',
    defaultTone: 'professional',
    defaultStyle: 'none',
    outputFormat: 'report',
    questions: [
      { key: 'fullName', labelBn: 'আপনার পূর্ণ নাম', inputType: 'text', required: true },
      { key: 'contactInfo', labelBn: 'যোগাযোগের তথ্য (ফোন, ইমেইল, লিংকডইন)', inputType: 'textarea', required: true },
      { key: 'summary', labelBn: 'প্রোফাইল সামারি (Professional Summary)', inputType: 'textarea', required: true, placeholderBn: '৩-৪ লাইনে নিজের দক্ষতা ও লক্ষ্য' },
      { key: 'experience', labelBn: 'কাজের অভিজ্ঞতা (Experience)', inputType: 'textarea', required: true, placeholderBn: 'কোম্পানি, পদবি, সাল, ও মূল দায়িত্ব (বুলেট পয়েন্টে)' },
      { key: 'education', labelBn: 'শিক্ষাগত যোগ্যতা (Education)', inputType: 'textarea', required: true, placeholderBn: 'ডিগ্রি, প্রতিষ্ঠান, সাল' },
      { key: 'skillsKeywords', labelBn: 'মূল দক্ষতা/Keywords (Skills)', inputType: 'textarea', required: true, placeholderBn: 'কমা দিয়ে আপনার ইন্ডাস্ট্রির সাপেক্ষে কি-ওয়ার্ড লিখুন' },
    ],
  },

  // 11) LinkedIn About / Profile Summary (Post format)
  {
    id: 'career-linkedin-about',
    titleBn: 'LinkedIn ‘About’/প্রোফাইল সামারি',
    categoryBn: CATEGORY,
    descriptionBn: 'লিংকডইন প্রোফাইলের About সেকশনের জন্য আকর্ষণীয় সামারি।',
    defaultDocType: 'social',
    defaultTone: 'professional',
    defaultStyle: 'none',
    outputFormat: 'post',
    questions: [
      { key: 'currentRole', labelBn: 'আপনার বর্তমান পেশা/পদবি', inputType: 'text', required: true, placeholderBn: 'উদাহরণ: Software Engineer' },
      { key: 'yearsOfExp', labelBn: 'কত বছরের অভিজ্ঞতা?', inputType: 'text', required: true, placeholderBn: 'উদাহরণ: ৫ বছরের' },
      { key: 'coreExpertise', labelBn: 'আপনার মূল দক্ষতা বা এক্সপার্টিজ কী?', inputType: 'textarea', required: true, placeholderBn: 'উদাহরণ: Full-stack development, Team leadership' },
      { key: 'passionsValues', labelBn: 'কাজের প্রতি আপনার প্যাশন বা মূল্যবোধ', inputType: 'textarea', required: true, placeholderBn: 'আপনি কী ধরণের কাজ করতে ভালোবাসেন' },
      { key: 'ctaContact', labelBn: 'যোগাযোগের আহ্বান (CTA)', inputType: 'textarea', required: false, placeholderBn: 'উদাহরণ: Let’s connect or email me at...' },
    ],
  },
];