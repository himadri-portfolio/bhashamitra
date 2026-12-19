// src/features/guidedDraft/templates/education.ts
import { DraftTemplate, Q } from './base';

const CATEGORY: DraftTemplate['categoryBn'] = 'শিক্ষা/ছাত্র';

export const EDUCATION_TEMPLATES: DraftTemplate[] = [
  // 1) School/college leave application
  {
    id: 'leave-application-student',
    titleBn: 'ছুটির আবেদন (স্কুল/কলেজ)',
    categoryBn: CATEGORY,
    descriptionBn: 'শিক্ষার্থীর জন্য ছুটির আবেদন লিখুন।',
    defaultDocType: 'official',
    defaultTone: 'formal',
    defaultStyle: 'none',
    outputFormat: 'letter',
    questions: [
      ...Q.recipientBlock,
      { key: 'studentName', labelBn: 'শিক্ষার্থীর নাম', inputType: 'text', required: true, placeholderBn: 'উদাহরণ: রাফি ইসলাম' },
      { key: 'studentClass', labelBn: 'শ্রেণি/বর্ষ', inputType: 'text', required: false, placeholderBn: 'উদাহরণ: নবম / প্রথম বর্ষ' },
      { key: 'studentRoll', labelBn: 'রোল/আইডি (ঐচ্ছিক)', inputType: 'text', required: false, placeholderBn: 'উদাহরণ: ১২৩৪' },
      { key: 'guardianName', labelBn: 'অভিভাবকের নাম (ঐচ্ছিক)', inputType: 'text', required: false, placeholderBn: 'উদাহরণ: মোঃ করিম' },
      { key: 'leaveReason', labelBn: 'ছুটির কারণ', inputType: 'textarea', required: true, placeholderBn: 'উদাহরণ: অসুস্থতা/পারিবারিক জরুরি কাজ' },
      { key: 'leaveStartDate', labelBn: 'ছুটি শুরুর তারিখ (ঐচ্ছিক)', inputType: 'date', required: false },
      { key: 'leaveEndDate', labelBn: 'ছুটি শেষের তারিখ (ঐচ্ছিক)', inputType: 'date', required: false },
      { key: 'leaveDays', labelBn: 'ছুটির দিনসংখ্যা (যদি তারিখ না দেন) (ঐচ্ছিক)', inputType: 'number', required: false, placeholderBn: 'উদাহরণ: ৩' },
    ],
  },

  // 2) Certificate / attestation request (generic)
  {
    id: 'certificate-request',
    titleBn: 'সার্টিফিকেট/প্রত্যয়ন আবেদন',
    categoryBn: CATEGORY,
    descriptionBn: 'প্রত্যয়নপত্র/সার্টিফিকেট চাওয়ার আবেদন লিখুন।',
    defaultDocType: 'official',
    defaultTone: 'formal',
    defaultStyle: 'none',
    outputFormat: 'letter',
    questions: [
      ...Q.recipientBlock,
      ...Q.senderBlock,
      {
        key: 'certificateType',
        labelBn: 'কোন সার্টিফিকেট/প্রত্যয়ন দরকার?',
        inputType: 'select',
        required: true,
        optionsBn: ['চরিত্র সনদ', 'অধ্যয়নরত সনদ', 'প্রত্যয়নপত্র (সাধারণ)', 'অন্যান্য'],
      },
      {
        key: 'certificatePurpose',
        labelBn: 'কেন প্রয়োজন (উদ্দেশ্য)',
        inputType: 'textarea',
        required: true,
        placeholderBn: 'উদাহরণ: চাকরির আবেদন/ভর্তি/ভিসা',
      },
      { key: 'studentIdOrRoll', labelBn: 'আইডি/রোল (ঐচ্ছিক)', inputType: 'text', required: false },
    ],
  },

  // 3) Admission Cancellation
  {
    id: 'admission-cancellation',
    titleBn: 'ভর্তি বাতিলের আবেদন',
    categoryBn: CATEGORY,
    descriptionBn: 'ভর্তি বাতিল এবং মূল কাগজপত্র ফেরত পাওয়ার আবেদন।',
    defaultDocType: 'official',
    defaultTone: 'formal',
    defaultStyle: 'none',
    outputFormat: 'letter',
    questions: [
      ...Q.recipientBlock,
      ...Q.senderBlock,
      { key: 'studentId', labelBn: 'আইডি/রোল নম্বর', inputType: 'text', required: true },
      { key: 'department', labelBn: 'বিভাগ/বিষয়', inputType: 'text', required: true },
      {
        key: 'cancelReason',
        labelBn: 'বাতিল করার কারণ',
        inputType: 'textarea',
        required: true,
        placeholderBn: 'উদাহরণ: অন্য প্রতিষ্ঠানে সুযোগ পাওয়া / ব্যক্তিগত কারণ',
      },
    ],
  },

  // 4) Fee Waiver Request (ID standardized)
  {
    id: 'edu-fee-waiver-application',
    titleBn: 'টিউশন ফি মওকুফের আবেদন',
    categoryBn: CATEGORY,
    descriptionBn: 'দরিদ্র বা মেধাবী কোটায় টিউশন ফি কমানোর আবেদন।',
    defaultDocType: 'official',
    defaultTone: 'formal',
    defaultStyle: 'none',
    outputFormat: 'letter',
    questions: [
      ...Q.recipientBlock,
      ...Q.senderBlock,
      { key: 'gpa', labelBn: 'বর্তমান জিপিএ/ফলাফল', inputType: 'text', required: true, placeholderBn: 'উদাহরণ: GPA 5.00' },
      {
        key: 'financialStatus',
        labelBn: 'আর্থিক অবস্থার বর্ণনা',
        inputType: 'textarea',
        required: true,
        placeholderBn: 'উদাহরণ: অভিভাবকের আয় কমে যাওয়া / অভাব-অনটন',
      },
    ],
  },

  // 5) Transfer Certificate (TC) Request (ID standardized)
  {
    id: 'edu-transfer-certificate-tc',
    titleBn: 'ছাড়পত্র (TC) পাওয়ার আবেদন',
    categoryBn: CATEGORY,
    descriptionBn: 'প্রতিষ্ঠান পরিবর্তনের জন্য ছাড়পত্র বা টিসি চাওয়ার আবেদন।',
    defaultDocType: 'official',
    defaultTone: 'formal',
    defaultStyle: 'none',
    outputFormat: 'letter',
    questions: [
      ...Q.recipientBlock,
      ...Q.senderBlock,
      { key: 'studentClass', labelBn: 'বর্তমান শ্রেণি/বর্ষ', inputType: 'text', required: true, placeholderBn: 'উদাহরণ: দ্বাদশ / তৃতীয় বর্ষ' },
      {
        key: 'tcReason',
        labelBn: 'ছাড়পত্র নেওয়ার কারণ',
        inputType: 'textarea',
        required: true,
        placeholderBn: 'উদাহরণ: বাবার বদলি / আবাসন পরিবর্তন',
      },
    ],
  },

  // 6) Extra Classes Request
  {
    id: 'extra-classes-request',
    titleBn: 'অতিরিক্ত ক্লাসের আবেদন',
    categoryBn: CATEGORY,
    descriptionBn: 'সিলেবাস শেষ করতে বা কঠিন বিষয়ে বাড়তি ক্লাসের অনুরোধ।',
    defaultDocType: 'official',
    defaultTone: 'formal',
    defaultStyle: 'none',
    outputFormat: 'letter',
    questions: [
      ...Q.recipientBlock,
      ...Q.senderBlock,
      { key: 'subject', labelBn: 'বিষয়ের নাম', inputType: 'text', required: true, placeholderBn: 'উদাহরণ: গণিত' },
      { key: 'topic', labelBn: 'কোন টপিকগুলো আলোচনা দরকার?', inputType: 'textarea', required: true, placeholderBn: '২–৫টি টপিক লিখুন' },
    ],
  },

  // 7) Library Card Request
  {
    id: 'library-card-request',
    titleBn: 'লাইব্রেরি কার্ডের আবেদন',
    categoryBn: CATEGORY,
    descriptionBn: 'নতুন লাইব্রেরি কার্ড বা হারিয়ে যাওয়া কার্ড পুনরায় পাওয়ার আবেদন।',
    defaultDocType: 'official',
    defaultTone: 'formal',
    defaultStyle: 'none',
    outputFormat: 'letter',
    questions: [
      ...Q.recipientBlock,
      ...Q.senderBlock,
      {
        key: 'requestType',
        labelBn: 'ধরণ',
        inputType: 'select',
        required: true,
        optionsBn: ['নতুন কার্ড', 'হারিয়ে যাওয়া কার্ড'],
      },
      { key: 'lostDate', labelBn: 'কার্ড হারানোর তারিখ (ঐচ্ছিক)', inputType: 'date', required: false },
    ],
  },

  // 8) Lab Access Request
  {
    id: 'lab-access-request',
    titleBn: 'ল্যাব ব্যবহারের অনুমতি',
    categoryBn: CATEGORY,
    descriptionBn: 'গবেষণা বা প্রজেক্টের জন্য ল্যাব ব্যবহারের অনুমতির আবেদন।',
    defaultDocType: 'official',
    defaultTone: 'formal',
    defaultStyle: 'none',
    outputFormat: 'letter',
    questions: [
      ...Q.recipientBlock,
      ...Q.senderBlock,
      { key: 'labName', labelBn: 'ল্যাবের নাম', inputType: 'text', required: true, placeholderBn: 'উদাহরণ: কম্পিউটার ল্যাব' },
      { key: 'purpose', labelBn: 'ব্যবহারের উদ্দেশ্য', inputType: 'textarea', required: true, placeholderBn: 'উদাহরণ: প্রজেক্ট/রিসার্চ কাজ' },
      { key: 'duration', labelBn: 'সময়কাল (ঐচ্ছিক)', inputType: 'text', required: false, placeholderBn: 'উদাহরণ: ২ সপ্তাহ / প্রতিদিন ২ ঘণ্টা' },
    ],
  },

  // 9) Scholarship Application (ID standardized)
  {
    id: 'edu-scholarship-application',
    titleBn: 'স্কলারশিপের আবেদন',
    categoryBn: CATEGORY,
    descriptionBn: 'মেধা বা বিশেষ কোটায় স্কলারশিপের জন্য আবেদন।',
    defaultDocType: 'official',
    defaultTone: 'formal',
    defaultStyle: 'none',
    outputFormat: 'letter',
    questions: [
      ...Q.recipientBlock,
      ...Q.senderBlock,
      { key: 'scholarshipName', labelBn: 'স্কলারশিপের নাম (ঐচ্ছিক)', inputType: 'text', required: false, placeholderBn: 'উদাহরণ: Merit Scholarship' },
      { key: 'achievements', labelBn: 'আপনার অর্জনগুলো', inputType: 'textarea', required: true, placeholderBn: 'ফলাফল/প্রতিযোগিতা/কার্যক্রম উল্লেখ করুন' },
    ],
  },

  // 10) Internship Request (ID standardized)
  {
    id: 'edu-internship-application',
    titleBn: 'ইন্টার্নশিপের আবেদন (শিক্ষার্থী)',
    categoryBn: CATEGORY,
    descriptionBn: 'শিক্ষা কার্যক্রমের অংশ হিসেবে ইন্টার্নশিপের আবেদন।',
    defaultDocType: 'official',
    defaultTone: 'formal',
    defaultStyle: 'none',
    outputFormat: 'letter',
    questions: [
      ...Q.recipientBlock,
      ...Q.senderBlock,
      { key: 'field', labelBn: 'পছন্দের ক্ষেত্র', inputType: 'text', required: true, placeholderBn: 'উদাহরণ: ব্যাংকিং/আইটি/মার্কেটিং' },
      { key: 'duration', labelBn: 'সময়কাল', inputType: 'text', required: true, placeholderBn: 'উদাহরণ: ৩ মাস' },
      { key: 'startTime', labelBn: 'কবে থেকে শুরু করতে চান (ঐচ্ছিক)', inputType: 'date', required: false },
    ],
  },

  // 11) Letter to Teacher (Guidance)
  {
    id: 'teacher-guidance-letter',
    titleBn: 'শিক্ষকের কাছে পরামর্শ চেয়ে চিঠি',
    categoryBn: CATEGORY,
    descriptionBn: 'পড়ালেখা বা ক্যারিয়ার বিষয়ে শিক্ষকের পরামর্শ চেয়ে আবেদন।',
    defaultDocType: 'official',
    defaultTone: 'formal',
    defaultStyle: 'none',
    outputFormat: 'letter',
    questions: [
      { key: 'teacherName', labelBn: 'শিক্ষকের নাম', inputType: 'text', required: true, placeholderBn: 'উদাহরণ: প্রফেসর/স্যার/ম্যাডাম' },
      ...Q.senderBlock,
      { key: 'topic', labelBn: 'বিষয়ের নাম', inputType: 'text', required: true, placeholderBn: 'উদাহরণ: ক্যারিয়ার প্ল্যানিং' },
      { key: 'query', labelBn: 'আপনার প্রশ্ন/জিজ্ঞাসা', inputType: 'textarea', required: true, placeholderBn: 'সংক্ষেপে লিখুন' },
    ],
  },

  // 12) Letter to Principal (Event Permission)
  {
    id: 'principal-event-permission',
    titleBn: 'অনুষ্ঠান আয়োজনের অনুমতি',
    categoryBn: CATEGORY,
    descriptionBn: 'স্কুল/কলেজ প্রাঙ্গণে কোনো অনুষ্ঠান করার অনুমতির আবেদন।',
    defaultDocType: 'official',
    defaultTone: 'formal',
    defaultStyle: 'none',
    outputFormat: 'letter',
    questions: [
      ...Q.recipientBlock,
      ...Q.senderBlock,
      { key: 'eventName', labelBn: 'অনুষ্ঠানের নাম', inputType: 'text', required: true, placeholderBn: 'উদাহরণ: বিজ্ঞান মেলা' },
      { key: 'date', labelBn: 'তারিখ', inputType: 'date', required: true },
      { key: 'venue', labelBn: 'স্থান', inputType: 'text', required: true, placeholderBn: 'উদাহরণ: স্কুল প্রাঙ্গণ' },
      { key: 'studentCount', labelBn: 'অংশগ্রহণকারীর সংখ্যা (ঐচ্ছিক)', inputType: 'number', required: false, placeholderBn: 'উদাহরণ: ৫০' },
    ],
  },

  // 13) Marksheet Correction (ID standardized)
  {
    id: 'edu-marksheet-correction',
    titleBn: 'মার্কশিট সংশোধনের আবেদন',
    categoryBn: CATEGORY,
    descriptionBn: 'মার্কশিটে ভুল তথ্য সংশোধনের জন্য আবেদন।',
    defaultDocType: 'official',
    defaultTone: 'formal',
    defaultStyle: 'none',
    outputFormat: 'letter',
    questions: [
      ...Q.recipientBlock,
      ...Q.senderBlock,
      { key: 'examName', labelBn: 'পরীক্ষার নাম', inputType: 'text', required: true, placeholderBn: 'উদাহরণ: ফাইনাল পরীক্ষা' },
      { key: 'correctionDetails', labelBn: 'কী সংশোধন করতে হবে?', inputType: 'textarea', required: true, placeholderBn: 'উদাহরণ: নাম/জন্মতারিখ/রোল' },
      { key: 'supportingDoc', labelBn: 'সমর্থনকারী কাগজ (ঐচ্ছিক)', inputType: 'text', required: false, placeholderBn: 'উদাহরণ: জন্মনিবন্ধন/এনআইডি/আগের সনদ' },
    ],
  },

  // 14) ID Card Reissue
  {
    id: 'id-reissue',
    titleBn: 'পরিচয়পত্র (ID Card) পুনরায় পাওয়ার আবেদন',
    categoryBn: CATEGORY,
    descriptionBn: 'হারিয়ে যাওয়া আইডি কার্ড পুনরায় পাওয়ার আবেদন।',
    defaultDocType: 'official',
    defaultTone: 'formal',
    defaultStyle: 'none',
    outputFormat: 'letter',
    questions: [
      ...Q.recipientBlock,
      ...Q.senderBlock,
      {
        key: 'reason',
        labelBn: 'কারণ',
        inputType: 'textarea',
        required: true,
        placeholderBn: 'উদাহরণ: হারিয়ে গেছে / নষ্ট হয়ে গেছে',
      },
      { key: 'lostDate', labelBn: 'হারানোর তারিখ (ঐচ্ছিক)', inputType: 'date', required: false },
    ],
  },

  // 15) Hostel Seat Request
  {
    id: 'hostel-seat-request',
    titleBn: 'হোস্টেল সিটের আবেদন',
    categoryBn: CATEGORY,
    descriptionBn: 'হোস্টেলে সিট বরাদ্দের জন্য আবেদন।',
    defaultDocType: 'official',
    defaultTone: 'formal',
    defaultStyle: 'none',
    outputFormat: 'letter',
    questions: [
      ...Q.recipientBlock,
      ...Q.senderBlock,
      { key: 'homeAddress', labelBn: 'স্থায়ী ঠিকানা', inputType: 'textarea', required: true, placeholderBn: 'সম্পূর্ণ ঠিকানা লিখুন' },
      { key: 'distance', labelBn: 'দূরত্ব (ঐচ্ছিক)', inputType: 'text', required: false, placeholderBn: 'উদাহরণ: ১২০ কিমি' },
      { key: 'reason', labelBn: 'কেন হোস্টেল প্রয়োজন (ঐচ্ছিক)', inputType: 'textarea', required: false, placeholderBn: 'সংক্ষেপে লিখুন' },
    ],
  },

  // 16) Change of Subject
  {
    id: 'subject-change-request',
    titleBn: 'বিষয় পরিবর্তনের আবেদন',
    categoryBn: CATEGORY,
    descriptionBn: 'ভর্তির পর বিষয় বা গ্রুপ পরিবর্তনের আবেদন।',
    defaultDocType: 'official',
    defaultTone: 'formal',
    defaultStyle: 'none',
    outputFormat: 'letter',
    questions: [
      ...Q.recipientBlock,
      ...Q.senderBlock,
      { key: 'currentSubject', labelBn: 'বর্তমান বিষয়', inputType: 'text', required: true, placeholderBn: 'উদাহরণ: বিজ্ঞান' },
      { key: 'newSubject', labelBn: 'পছন্দের নতুন বিষয়', inputType: 'text', required: true, placeholderBn: 'উদাহরণ: মানবিক' },
      { key: 'reason', labelBn: 'পরিবর্তনের কারণ (ঐচ্ছিক)', inputType: 'textarea', required: false, placeholderBn: 'সংক্ষেপে লিখুন' },
    ],
  },

  // 17) Exam Re-evaluation
  {
    id: 'exam-reevaluation',
    titleBn: 'খাতা চ্যালেঞ্জ/পুনঃনিরীক্ষণ আবেদন',
    categoryBn: CATEGORY,
    descriptionBn: 'পরীক্ষার ফলাফল সন্তোষজনক না হলে খাতা পুনঃনিরীক্ষণ আবেদন।',
    defaultDocType: 'official',
    defaultTone: 'formal',
    defaultStyle: 'none',
    outputFormat: 'letter',
    questions: [
      ...Q.recipientBlock,
      ...Q.senderBlock,
      { key: 'subject', labelBn: 'বিষয়ের নাম', inputType: 'text', required: true, placeholderBn: 'উদাহরণ: পদার্থবিজ্ঞান' },
      { key: 'roll', labelBn: 'রোল নম্বর', inputType: 'text', required: true, placeholderBn: 'উদাহরণ: ১২৩' },
      { key: 'examName', labelBn: 'পরীক্ষার নাম (ঐচ্ছিক)', inputType: 'text', required: false, placeholderBn: 'উদাহরণ: বার্ষিক পরীক্ষা' },
    ],
  },

  // 18) Industrial Visit Permission
  {
    id: 'industrial-visit',
    titleBn: 'ইন্ডাস্ট্রিয়াল ভিজিটের অনুমতি',
    categoryBn: CATEGORY,
    descriptionBn: 'শিক্ষামূলক ভ্রমণের জন্য কোনো ইন্ডাস্ট্রি/প্রতিষ্ঠান পরিদর্শনের অনুমতি।',
    defaultDocType: 'official',
    defaultTone: 'formal',
    defaultStyle: 'none',
    outputFormat: 'letter',
    questions: [
      ...Q.recipientBlock,
      ...Q.senderBlock,
      { key: 'industryName', labelBn: 'প্রতিষ্ঠানের নাম', inputType: 'text', required: true, placeholderBn: 'উদাহরণ: ABC Industries' },
      { key: 'studentCount', labelBn: 'শিক্ষার্থীর সংখ্যা', inputType: 'number', required: true, placeholderBn: 'উদাহরণ: ৪০' },
      { key: 'date', labelBn: 'তারিখ (ঐচ্ছিক)', inputType: 'date', required: false },
    ],
  },

  // 19) Parent's Letter to School
  {
    id: 'parent-school-letter',
    titleBn: 'অভিভাবকের আবেদনপত্র (স্কুল/কলেজ)',
    categoryBn: CATEGORY,
    descriptionBn: 'অভিভাবকের পক্ষ থেকে কোনো অনুরোধ বা তথ্য প্রদান।',
    defaultDocType: 'official',
    defaultTone: 'formal',
    defaultStyle: 'none',
    outputFormat: 'letter',
    questions: [
      ...Q.recipientBlock,
      { key: 'parentName', labelBn: 'অভিভাবকের নাম', inputType: 'text', required: true, placeholderBn: 'উদাহরণ: মোঃ করিম' },
      { key: 'studentName', labelBn: 'শিক্ষার্থীর নাম', inputType: 'text', required: true, placeholderBn: 'উদাহরণ: রাফি ইসলাম' },
      { key: 'studentClass', labelBn: 'শ্রেণি/বর্ষ (ঐচ্ছিক)', inputType: 'text', required: false, placeholderBn: 'উদাহরণ: নবম' },
      { key: 'message', labelBn: 'আপনার বার্তা', inputType: 'textarea', required: true, placeholderBn: 'সংক্ষেপে লিখুন' },
    ],
  },

  // 20) Teacher's Letter to Parent
  {
    id: 'teacher-parent-letter',
    titleBn: 'অভিভাবককে শিক্ষকের চিঠি',
    categoryBn: CATEGORY,
    descriptionBn: 'শিক্ষার্থীর ফলাফল বা আচরণ নিয়ে অভিভাবককে চিঠি।',
    defaultDocType: 'official',
    defaultTone: 'formal',
    defaultStyle: 'none',
    outputFormat: 'letter',
    questions: [
      { key: 'parentName', labelBn: 'অভিভাবকের নাম (ঐচ্ছিক)', inputType: 'text', required: false, placeholderBn: 'উদাহরণ: মোঃ করিম' },
      { key: 'studentName', labelBn: 'শিক্ষার্থীর নাম', inputType: 'text', required: true, placeholderBn: 'উদাহরণ: রাফি ইসলাম' },
      { key: 'message', labelBn: 'বার্তা/বিস্তারিত', inputType: 'textarea', required: true, placeholderBn: 'ফলাফল/আচরণ/পরামর্শ লিখুন' },
      { key: 'contact', labelBn: 'যোগাযোগ (ঐচ্ছিক)', inputType: 'text', required: false, placeholderBn: 'উদাহরণ: ক্লাস টিচার, ফোন/ইমেইল' },
    ],
  },

  // 21) Student Seminar Invitation
  {
    id: 'student-seminar-invite',
    titleBn: 'সেমিনারের আমন্ত্রণ (শিক্ষার্থী)',
    categoryBn: CATEGORY,
    descriptionBn: 'কোনো শিক্ষামূলক সেমিনার বা ওয়ার্কশপে শিক্ষার্থীদের আমন্ত্রণ।',
    defaultDocType: 'official',
    defaultTone: 'formal',
    defaultStyle: 'none',
    outputFormat: 'letter',
    questions: [
      ...Q.senderBlock,
      { key: 'seminarName', labelBn: 'সেমিনারের নাম', inputType: 'text', required: true, placeholderBn: 'উদাহরণ: ক্যারিয়ার সেমিনার' },
      { key: 'date', labelBn: 'তারিখ', inputType: 'date', required: true },
      { key: 'speaker', labelBn: 'বক্তা (ঐচ্ছিক)', inputType: 'text', required: false, placeholderBn: 'উদাহরণ: বিশেষ অতিথি' },
      { key: 'venue', labelBn: 'স্থান (ঐচ্ছিক)', inputType: 'text', required: false, placeholderBn: 'উদাহরণ: অডিটোরিয়াম' },
    ],
  },

  // 22) Alumni Meet Invitation
  {
    id: 'alumni-meet-invite',
    titleBn: 'অ্যালামনাই মিট আমন্ত্রণ',
    categoryBn: CATEGORY,
    descriptionBn: 'প্রাক্তন শিক্ষার্থীদের পুনর্মিলনী অনুষ্ঠানের আমন্ত্রণ।',
    defaultDocType: 'official',
    defaultTone: 'formal',
    defaultStyle: 'none',
    outputFormat: 'letter',
    questions: [
      ...Q.senderBlock,
      { key: 'batch', labelBn: 'কোন ব্যাচ/সাল (ঐচ্ছিক)', inputType: 'text', required: false, placeholderBn: 'উদাহরণ: ২০১৮' },
      { key: 'date', labelBn: 'তারিখ', inputType: 'date', required: true },
      { key: 'venue', labelBn: 'স্থান', inputType: 'text', required: true, placeholderBn: 'উদাহরণ: কলেজ অডিটোরিয়াম' },
    ],
  },

  // 23) Stipend Application
  {
    id: 'stipend-application',
    titleBn: 'উপবৃত্তির আবেদন',
    categoryBn: CATEGORY,
    descriptionBn: 'সরকারি বা বেসরকারি উপবৃত্তির জন্য আবেদন।',
    defaultDocType: 'official',
    defaultTone: 'formal',
    defaultStyle: 'none',
    outputFormat: 'letter',
    questions: [
      ...Q.recipientBlock,
      ...Q.senderBlock,
      { key: 'income', labelBn: 'পরিবারের বার্ষিক আয়', inputType: 'text', required: true, placeholderBn: 'উদাহরণ: ২,৫০,০০০ টাকা' },
      { key: 'reason', labelBn: 'কেন প্রয়োজন?', inputType: 'textarea', required: true, placeholderBn: 'সংক্ষেপে লিখুন' },
    ],
  },

  // 24) Character Certificate Request (ID standardized)
  {
    id: 'edu-character-certificate',
    titleBn: 'চারিত্রিক সনদের আবেদন',
    categoryBn: CATEGORY,
    descriptionBn: 'শিক্ষা প্রতিষ্ঠান থেকে চারিত্রিক সনদ পাওয়ার আবেদন।',
    defaultDocType: 'official',
    defaultTone: 'formal',
    defaultStyle: 'none',
    outputFormat: 'letter',
    questions: [
      ...Q.recipientBlock,
      ...Q.senderBlock,
      { key: 'passingYear', labelBn: 'উত্তীর্ণ হওয়ার সাল', inputType: 'text', required: true, placeholderBn: 'উদাহরণ: ২০২৩' },
      { key: 'studentId', labelBn: 'আইডি/রোল (ঐচ্ছিক)', inputType: 'text', required: false },
    ],
  },

  // 25) Exam Attendance Application
  {
    id: 'edu-exam-attendance-application',
    titleBn: 'পরীক্ষায় অংশগ্রহণের আবেদন',
    categoryBn: CATEGORY,
    descriptionBn: 'অসুস্থতা বা অন্য কারণে পরীক্ষা দিতে না পারার পর পুনরায় অংশগ্রহণের অনুমতি।',
    defaultDocType: 'academic',
    defaultTone: 'formal',
    defaultStyle: 'none',
    outputFormat: 'letter',
    questions: [
      ...Q.recipientBlock,
      ...Q.senderBlock,
      { key: 'examName', labelBn: 'পরীক্ষার নাম', inputType: 'text', required: true },
      { key: 'reason', labelBn: 'অনুপস্থিতির কারণ', inputType: 'textarea', required: true, placeholderBn: 'সংক্ষেপে লিখুন' },
    ],
  },

  // 26) Admit Card Issue
  {
    id: 'edu-admit-card-issue',
    titleBn: 'অ্যাডমিট কার্ড সংক্রান্ত আবেদন',
    categoryBn: CATEGORY,
    descriptionBn: 'অ্যাডমিট কার্ড হারিয়ে গেলে বা না পেলে তা পাওয়ার আবেদন।',
    defaultDocType: 'academic',
    defaultTone: 'formal',
    defaultStyle: 'none',
    outputFormat: 'letter',
    questions: [
      ...Q.recipientBlock,
      ...Q.senderBlock,
      { key: 'examName', labelBn: 'পরীক্ষার নাম', inputType: 'text', required: true },
      { key: 'studentId', labelBn: 'রোল/আইডি', inputType: 'text', required: true },
    ],
  },

  // 27) Fee Deadline Extension
  {
    id: 'edu-fee-deadline-extension',
    titleBn: 'ফি জমার সময় বাড়ানোর আবেদন',
    categoryBn: CATEGORY,
    descriptionBn: 'ভর্তি বা পরীক্ষার ফি দেওয়ার সময়সীমা বাড়ানোর অনুরোধ।',
    defaultDocType: 'academic',
    defaultTone: 'formal',
    defaultStyle: 'none',
    outputFormat: 'letter',
    questions: [
      ...Q.recipientBlock,
      ...Q.senderBlock,
      { key: 'feeType', labelBn: 'ফি-র ধরণ', inputType: 'text', required: true, placeholderBn: 'উদাহরণ: টিউশন ফি / পরীক্ষার ফি' },
      { key: 'requestedDate', labelBn: 'কত তারিখ পর্যন্ত সময় চান', inputType: 'date', required: true },
      { key: 'reason', labelBn: 'সময় বাড়ানোর কারণ', inputType: 'textarea', required: true, placeholderBn: 'সংক্ষেপে লিখুন' },
    ],
  },

  // 28) Bonafide Certificate
  {
    id: 'edu-bonafide-certificate',
    titleBn: 'বোনাফাইড সনদ আবেদন',
    categoryBn: CATEGORY,
    descriptionBn: 'প্রতিষ্ঠানের নিয়মিত শিক্ষার্থী হিসেবে প্রমাণের জন্য আবেদন।',
    defaultDocType: 'academic',
    defaultTone: 'formal',
    defaultStyle: 'none',
    outputFormat: 'letter',
    questions: [
      ...Q.recipientBlock,
      ...Q.senderBlock,
      { key: 'purpose', labelBn: 'উদ্দেশ্য (কেন প্রয়োজন)', inputType: 'textarea', required: true, placeholderBn: 'উদাহরণ: ভিসা/ভর্তি/স্কলারশিপ' },
    ],
  },

  // 29) Scholarship Recommendation Request
  {
    id: 'edu-scholarship-recommendation',
    titleBn: 'স্কলারশিপের জন্য সুপারিশ চাওয়া',
    categoryBn: CATEGORY,
    descriptionBn: 'শিক্ষকের কাছে স্কলারশিপের জন্য সুপারিশপত্র/Recommendation Letter চাওয়া।',
    defaultDocType: 'academic',
    defaultTone: 'formal',
    defaultStyle: 'none',
    outputFormat: 'letter',
    questions: [
      { key: 'teacherName', labelBn: 'শিক্ষকের নাম/পদবি', inputType: 'text', required: true, placeholderBn: 'উদাহরণ: প্রফেসর/স্যার/ম্যাডাম' },
      ...Q.senderBlock,
      { key: 'scholarshipName', labelBn: 'স্কলারশিপের নাম', inputType: 'text', required: true, placeholderBn: 'উদাহরণ: Merit Scholarship' },
      { key: 'achievements', labelBn: 'আপনার কিছু উল্লেখযোগ্য অর্জন', inputType: 'textarea', required: true, placeholderBn: 'ফলাফল/প্রকল্প/ক্লাব/পুরস্কার' },
    ],
  },

  // 30) Official Email to Supervisor/Teacher
  {
    id: 'edu-email-supervisor-project',
    titleBn: 'শিক্ষক/সুপারভাইজারকে অফিসিয়াল ইমেইল (প্রজেক্ট/থিসিস)',
    categoryBn: CATEGORY,
    descriptionBn: 'প্রজেক্ট বা থিসিস সংক্রান্ত আপডেটের জন্য সুপারভাইজারকে ইমেইল।',
    defaultDocType: 'academic',
    defaultTone: 'formal',
    defaultStyle: 'none',
    outputFormat: 'email',
    questions: [
      { key: 'supervisorName', labelBn: 'সুপারভাইজারের নাম', inputType: 'text', required: true, placeholderBn: 'উদাহরণ: ড. রহমান' },
      { key: 'projectTitle', labelBn: 'প্রজেক্ট/থিসিস শিরোনাম', inputType: 'text', required: true, placeholderBn: 'উদাহরণ: Final Year Project' },
      ...Q.senderBlock,
      { key: 'updateMessage', labelBn: 'আপনার আপডেট বা জিজ্ঞাসা', inputType: 'textarea', required: true, placeholderBn: 'সংক্ষেপে লিখুন' },
    ],
  },

  // 31) Reference Letter Request
  {
    id: 'edu-reference-letter-request',
    titleBn: 'রেফারেন্স চিঠি চাওয়া',
    categoryBn: CATEGORY,
    descriptionBn: 'উচ্চশিক্ষা বা চাকরির জন্য রেফারেন্স লেটার/Recommendation অনুরোধ।',
    defaultDocType: 'academic',
    defaultTone: 'formal',
    defaultStyle: 'none',
    outputFormat: 'letter',
    questions: [
      { key: 'teacherName', labelBn: 'শিক্ষকের নাম', inputType: 'text', required: true, placeholderBn: 'উদাহরণ: প্রফেসর/স্যার/ম্যাডাম' },
      ...Q.senderBlock,
      { key: 'purpose', labelBn: 'রেফারেন্সের উদ্দেশ্য', inputType: 'textarea', required: true, placeholderBn: 'উদাহরণ: স্কলারশিপ/ভর্তি/চাকরি' },
    ],
  },

  // 32) Assignment Cover Page
  {
    id: 'edu-assignment-cover-page',
    titleBn: 'অ্যাসাইনমেন্ট কভার পেজ',
    categoryBn: CATEGORY,
    descriptionBn: 'অ্যাসাইনমেন্ট বা ল্যাব রিপোর্টের জন্য ফরম্যাটেড কভার পেজ।',
    defaultDocType: 'academic',
    defaultTone: 'formal',
    defaultStyle: 'none',
    outputFormat: 'notice',
    questions: [
      { key: 'title', labelBn: 'অ্যাসাইনমেন্টের শিরোনাম', inputType: 'text', required: true, placeholderBn: 'উদাহরণ: Assignment-1' },
      { key: 'courseName', labelBn: 'কোর্সের নাম ও কোড', inputType: 'text', required: true, placeholderBn: 'উদাহরণ: CSE-101' },
      { key: 'submittedTo', labelBn: 'কার নিকট জমা দিচ্ছেন (শিক্ষকের নাম/পদবি)', inputType: 'text', required: true, placeholderBn: 'উদাহরণ: জনাব/ড. ...' },
      ...Q.senderBlock,
      { key: 'submissionDate', labelBn: 'জমা দেওয়ার তারিখ', inputType: 'date', required: true },
    ],
  },

  // 33) Formatted Submission Note
  {
    id: 'edu-formatted-submission-note',
    titleBn: 'ফরম্যাটেড সাবমিশন নোট',
    categoryBn: CATEGORY,
    descriptionBn: 'অ্যাসাইনমেন্ট বা রিপোর্ট জমা দেওয়ার সময় সংক্ষিপ্ত কাভার নোট।',
    defaultDocType: 'academic',
    defaultTone: 'formal',
    defaultStyle: 'none',
    outputFormat: 'letter',
    questions: [
      ...Q.recipientBlock,
      ...Q.senderBlock,
      { key: 'workTitle', labelBn: 'জমা দেওয়া কাজের শিরোনাম', inputType: 'text', required: true, placeholderBn: 'উদাহরণ: Lab Report-2' },
      { key: 'briefNote', labelBn: 'সংক্ষিপ্ত নোট (ঐচ্ছিক)', inputType: 'textarea', required: false, placeholderBn: '১–৩ লাইনে লিখুন' },
    ],
  },

  // 34) Lab Report Template
  {
    id: 'edu-lab-report-template',
    titleBn: 'ল্যাব রিপোর্ট (Objective/Method/Result/Conclusion)',
    categoryBn: CATEGORY,
    descriptionBn: 'সায়েন্স বা ইঞ্জিনিয়ারিং ল্যাব রিপোর্টের জন্য স্ট্রাকচার্ড ফরম্যাট।',
    defaultDocType: 'academic',
    defaultTone: 'formal',
    defaultStyle: 'none',
    outputFormat: 'proposal',
    questions: [
      { key: 'expTitle', labelBn: 'এক্সপেরিমেন্টের নাম', inputType: 'text', required: true, placeholderBn: 'উদাহরণ: Ohm’s Law' },
      { key: 'objective', labelBn: 'উদ্দেশ্য (Objective)', inputType: 'textarea', required: true },
      { key: 'methodology', labelBn: 'পদ্ধতি (Methodology)', inputType: 'textarea', required: true },
      { key: 'result', labelBn: 'ফলাফল (Result)', inputType: 'textarea', required: true },
      { key: 'conclusion', labelBn: 'উপসংহার (Conclusion)', inputType: 'textarea', required: true },
    ],
  },

  // 35) Short Research Proposal
  {
    id: 'edu-research-proposal-short',
    titleBn: 'সংক্ষিপ্ত রিসার্চ প্রপোজাল',
    categoryBn: CATEGORY,
    descriptionBn: 'গবেষণার বিষয় ও পদ্ধতি নিয়ে সংক্ষিপ্ত প্রাথমিক প্রস্তাব।',
    defaultDocType: 'academic',
    defaultTone: 'formal',
    defaultStyle: 'none',
    outputFormat: 'proposal',
    questions: [
      { key: 'researchTitle', labelBn: 'রিসার্চ শিরোনাম', inputType: 'text', required: true },
      { key: 'problemStatement', labelBn: 'সমস্যার বিবরণ', inputType: 'textarea', required: true },
      { key: 'goals', labelBn: 'গবেষণার লক্ষ্য', inputType: 'textarea', required: true },
      { key: 'methodology', labelBn: 'পদ্ধতি', inputType: 'textarea', required: true },
    ],
  },

  // 36) Thesis/Project Abstract
  {
    id: 'edu-thesis-abstract',
    titleBn: 'থিসিস/প্রজেক্ট Abstract',
    categoryBn: CATEGORY,
    descriptionBn: 'থিসিস বা প্রজেক্টের সংক্ষিপ্ত সারসংক্ষেপ বা অ্যাবস্ট্রাক্ট।',
    defaultDocType: 'academic',
    defaultTone: 'formal',
    defaultStyle: 'none',
    outputFormat: 'proposal',
    questions: [
      { key: 'title', labelBn: 'থিসিস/প্রজেক্ট শিরোনাম', inputType: 'text', required: true },
      { key: 'abstractBody', labelBn: 'অ্যাবস্ট্রাক্ট কন্টেন্ট', inputType: 'textarea', required: true },
      { key: 'wordLimit', labelBn: 'শব্দসীমা (ঐচ্ছিক)', inputType: 'number', required: false, placeholderBn: 'উদাহরণ: ২৫০' },
    ],
  },

  // 37) Class Notes / Lecture Summary
  {
    id: 'edu-class-notes-summary',
    titleBn: 'ক্লাস নোট/লেকচার সামারি',
    categoryBn: CATEGORY,
    descriptionBn: 'ক্লাসের লেকচার বা নোটের একটি সুন্দর সারসংক্ষেপ।',
    defaultDocType: 'academic',
    defaultTone: 'formal',
    defaultStyle: 'none',
    outputFormat: 'report',
    questions: [
      { key: 'courseCode', labelBn: 'কোর্সের নাম/কোড', inputType: 'text', required: true, placeholderBn: 'উদাহরণ: CSE-101' },
      { key: 'lectureTopic', labelBn: 'লেকচারের মূল বিষয়', inputType: 'text', required: true, placeholderBn: 'উদাহরণ: Database Normalization' },
      { key: 'keyPoints', labelBn: 'গুরুত্বপূর্ণ পয়েন্টসমূহ', inputType: 'textarea', required: true, placeholderBn: 'পয়েন্ট আকারে লিখুন' },
      { key: 'actionItems', labelBn: 'পরবর্তী কাজ/অ্যাসাইনমেন্ট (ঐচ্ছিক)', inputType: 'textarea', required: false },
    ],
  },

  // 38) Chapter / Book Summary
  {
    id: 'edu-chapter-summary',
    titleBn: 'অধ্যায়/বইয়ের সারসংক্ষেপ',
    categoryBn: CATEGORY,
    descriptionBn: 'কোনো নির্দিষ্ট বই বা অধ্যায়ের মূল কথা বা সারসংক্ষেপ।',
    defaultDocType: 'academic',
    defaultTone: 'academic',
    defaultStyle: 'none',
    outputFormat: 'report',
    questions: [
      { key: 'bookName', labelBn: 'বইয়ের নাম', inputType: 'text', required: true },
      { key: 'chapterName', labelBn: 'অধ্যায়ের নাম/নম্বর', inputType: 'text', required: true },
      { key: 'coreMessage', labelBn: 'মূল বক্তব্য', inputType: 'textarea', required: true },
    ],
  },

  // 39) Weekly Study Plan
  {
    id: 'edu-study-plan-weekly',
    titleBn: 'সাপ্তাহিক পড়াশোনার পরিকল্পনা',
    categoryBn: CATEGORY,
    descriptionBn: 'সপ্তাহের কাজের তালিকা বা পড়াশোনার রুটিন।',
    defaultDocType: 'academic',
    defaultTone: 'formal',
    defaultStyle: 'none',
    outputFormat: 'report',
    questions: [
      { key: 'weekDates', labelBn: 'সপ্তাহের শুরুর ও শেষের তারিখ', inputType: 'text', required: true, placeholderBn: 'উদাহরণ: ১-৭ জানুয়ারি' },
      { key: 'goals', labelBn: 'এই সপ্তাহের মূল লক্ষ্য', inputType: 'textarea', required: true },
      { key: 'subjects', labelBn: 'যেসব বিষয় পড়বেন', inputType: 'textarea', required: true },
      { key: 'deadlines', labelBn: 'অ্যাসাইনমেন্ট/পরীক্ষার ডেডলাইন (ঐচ্ছিক)', inputType: 'textarea', required: false },
    ],
  },

  // 40) Presentation Outline
  {
    id: 'edu-presentation-outline',
    titleBn: 'প্রেজেন্টেশন আউটলাইন (Slide Outline)',
    categoryBn: CATEGORY,
    descriptionBn: 'প্রেজেন্টেশনের স্লাইডগুলোর জন্য একটি কাঠামো তৈরি করুন।',
    defaultDocType: 'academic',
    defaultTone: 'professional',
    defaultStyle: 'none',
    outputFormat: 'report',
    questions: [
      { key: 'topic', labelBn: 'প্রেজেন্টেশনের বিষয়', inputType: 'text', required: true },
      { key: 'slideCount', labelBn: 'কতগুলো স্লাইড হবে?', inputType: 'number', required: true, placeholderBn: 'উদাহরণ: ১০' },
      { key: 'mainPoints', labelBn: 'মূল পয়েন্টসমূহ', inputType: 'textarea', required: true },
    ],
  },

  // 41) Assignment Checklist
  {
    id: 'edu-assignment-checklist',
    titleBn: 'অ্যাসাইনমেন্ট চেকলিস্ট',
    categoryBn: CATEGORY,
    descriptionBn: 'অ্যাসাইনমেন্ট জমা দেওয়ার আগে করণীয় কাজের চেকলিস্ট।',
    defaultDocType: 'academic',
    defaultTone: 'formal',
    defaultStyle: 'none',
    outputFormat: 'report',
    questions: [
      { key: 'assignmentName', labelBn: 'অ্যাসাইনমেন্টের নাম', inputType: 'text', required: true },
      { key: 'requirements', labelBn: 'কী কী থাকা বাধ্যতামূলক', inputType: 'textarea', required: true, placeholderBn: 'উদাহরণ: কভার পেজ, রেফারেন্স...' },
      { key: 'deadline', labelBn: 'জমা দেওয়ার শেষ তারিখ', inputType: 'date', required: true },
    ],
  },

  // 42) Student CV / Resume
  {
    id: 'edu-student-cv-resume',
    titleBn: 'শিক্ষার্থীর সিভি/রিজিউমে',
    categoryBn: CATEGORY,
    descriptionBn: 'শিক্ষার্থীদের জন্য একটি স্ট্যান্ডার্ড সিভি বা রিজিউমে ফরম্যাট।',
    defaultDocType: 'official',
    defaultTone: 'formal',
    defaultStyle: 'none',
    outputFormat: 'report',
    questions: [
      { key: 'fullName', labelBn: 'পূর্ণ নাম', inputType: 'text', required: true },
      { key: 'objective', labelBn: 'ক্যারিয়ার অবজেক্টিভ', inputType: 'textarea', required: true },
      { key: 'education', labelBn: 'শিক্ষাগত যোগ্যতা', inputType: 'textarea', required: true, placeholderBn: 'সর্বশেষ ডিগ্রি আগে দিন' },
      { key: 'skills', labelBn: 'দক্ষতাসমূহ', inputType: 'textarea', required: true, placeholderBn: 'কম্পিউটার/ভাষা/অন্যান্য' },
      { key: 'contactInfo', labelBn: 'যোগাযোগের ঠিকানা (ইমেইল/ফোন)', inputType: 'textarea', required: true },
    ],
  },

  // 43) Statement of Purpose (Admission)
  {
    id: 'edu-sop-admission',
    titleBn: 'SOP (ভর্তি)',
    categoryBn: CATEGORY,
    descriptionBn: 'ভর্তির উদ্দেশ্যে Statement of Purpose (SOP)।',
    defaultDocType: 'academic',
    defaultTone: 'persuasive',
    defaultStyle: 'none',
    outputFormat: 'report',
    questions: [
      { key: 'targetUniversity', labelBn: 'বিশ্ববিদ্যালয়ের নাম', inputType: 'text', required: true },
      { key: 'targetSubject', labelBn: 'পছন্দের বিষয়/প্রোগ্রাম', inputType: 'text', required: true },
      { key: 'motivation', labelBn: 'কেন এই বিষয়টি পড়তে চান?', inputType: 'textarea', required: true },
      { key: 'futureGoals', labelBn: 'ভবিষ্যৎ লক্ষ্য', inputType: 'textarea', required: true },
    ],
  },

  // 44) Statement of Purpose (Scholarship)
  {
    id: 'edu-sop-scholarship',
    titleBn: 'SOP (স্কলারশিপ)',
    categoryBn: CATEGORY,
    descriptionBn: 'স্কলারশিপ বা বৃত্তির উদ্দেশ্যে Statement of Purpose (SOP)।',
    defaultDocType: 'academic',
    defaultTone: 'persuasive',
    defaultStyle: 'none',
    outputFormat: 'report',
    questions: [
      { key: 'scholarshipName', labelBn: 'স্কলারশিপের নাম', inputType: 'text', required: true },
      { key: 'financialNeed', labelBn: 'কেন এই স্কলারশিপ আপনার প্রয়োজন?', inputType: 'textarea', required: true },
      { key: 'academicExcellence', labelBn: 'আপনার একাডেমিক অর্জনসমূহ', inputType: 'textarea', required: true },
      { key: 'impact', labelBn: 'এই স্কলারশিপ আপনার লক্ষ্যে পৌঁছাতে কীভাবে সাহায্য করবে?', inputType: 'textarea', required: true },
    ],
  },

  // 45) Email to Teacher (Subject Clarification)
  {
    id: 'edu-email-teacher-clarification',
    titleBn: 'শিক্ষককে ইমেইল (বিষয় পরিষ্কারকরণ)',
    categoryBn: CATEGORY,
    descriptionBn: 'কোনো নির্দিষ্ট বিষয় বা টপিক বুঝতে শিক্ষকের সাহায্য চেয়ে ইমেইল।',
    defaultDocType: 'academic',
    defaultTone: 'formal',
    defaultStyle: 'none',
    outputFormat: 'email',
    questions: [
      { key: 'teacherName', labelBn: 'শিক্ষকের নাম', inputType: 'text', required: true },
      { key: 'courseInfo', labelBn: 'কোর্স কোড/নাম', inputType: 'text', required: true },
      { key: 'confusingTopic', labelBn: 'কোন বিষয়টি বুঝতে সমস্যা হচ্ছে?', inputType: 'textarea', required: true },
      { key: 'specificQuestion', labelBn: 'আপনার সুনির্দিষ্ট প্রশ্ন (ঐচ্ছিক)', inputType: 'textarea', required: false },
    ],
  },

  // 46) Email to Supervisor (Meeting Request)
  {
    id: 'edu-email-supervisor-meeting',
    titleBn: 'সুপারভাইজারকে মিটিং অনুরোধ (ইমেইল)',
    categoryBn: CATEGORY,
    descriptionBn: 'থিসিস বা প্রজেক্ট নিয়ে মিটিং করার জন্য সুপারভাইজারকে অনুরোধ ইমেইল।',
    defaultDocType: 'academic',
    defaultTone: 'formal',
    defaultStyle: 'none',
    outputFormat: 'email',
    questions: [
      { key: 'supervisorName', labelBn: 'সুপারভাইজারের নাম', inputType: 'text', required: true },
      { key: 'meetingPurpose', labelBn: 'মিটিংয়ের উদ্দেশ্য', inputType: 'textarea', required: true, placeholderBn: 'উদাহরণ: প্রজেক্ট আপডেট বা সমস্যা আলোচনা' },
      { key: 'proposedTime', labelBn: 'প্রস্তাবিত সময় (ঐচ্ছিক)', inputType: 'text', required: false, placeholderBn: 'উদাহরণ: আগামী সোমবার সকাল ১০টা' },
    ],
  },

  // 47) Viva / Interview Self Intro
  {
    id: 'edu-viva-interview-self-intro',
    titleBn: 'ভাইভা/ইন্টারভিউ সেলফ ইন্ট্রো (Script)',
    categoryBn: CATEGORY,
    descriptionBn: 'ভাইভা বা ইন্টারভিউয়ের শুরুতে নিজের সম্পর্কে বলার জন্য স্ক্রিপ্ট।',
    defaultDocType: 'official',
    defaultTone: 'professional',
    defaultStyle: 'none',
    outputFormat: 'report',
    questions: [
      { key: 'fullName', labelBn: 'আপনার নাম', inputType: 'text', required: true },
      { key: 'currentStatus', labelBn: 'বর্তমান অবস্থা', inputType: 'text', required: true, placeholderBn: 'উদাহরণ: ঢাকা বিশ্ববিদ্যালয়ের ছাত্র' },
      { key: 'keyStrengths', labelBn: 'আপনার মূল শক্তি/দক্ষতা', inputType: 'textarea', required: true, placeholderBn: 'উদাহরণ: প্রোগ্রামিং, যোগাযোগ দক্ষতা' },
      { key: 'goals', labelBn: 'আপনার লক্ষ্য (ঐচ্ছিক)', inputType: 'textarea', required: false },
    ],
  },

  // 48) Structured Research Outline
  {
    id: 'edu-research-outline-structured',
    titleBn: 'রিসার্চ রিপোর্ট আউটলাইন (Structured)',
    categoryBn: CATEGORY,
    descriptionBn: 'যেকোনো রিসার্চ রিপোর্ট লেখার প্রাথমিক কাঠামো।',
    defaultDocType: 'academic',
    defaultTone: 'formal',
    defaultStyle: 'none',
    outputFormat: 'report',
    questions: [
      { key: 'researchTopic', labelBn: 'গবেষণার বিষয়', inputType: 'text', required: true },
      { key: 'researchQuestions', labelBn: 'গবেষণার প্রশ্নসমূহ (Research Questions)', inputType: 'textarea', required: true },
      { key: 'chapters', labelBn: 'সম্ভাব্য অধ্যায়সমূহ', inputType: 'textarea', required: true, placeholderBn: 'যেমন: Introduction, Literature Review...' },
    ],
  },
];