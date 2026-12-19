// src/features/guidedDraft/templates/office.ts
import { DraftTemplate, Q } from './base';

const CATEGORY: DraftTemplate['categoryBn'] = 'অফিস/দাপ্তরিক';

export const OFFICE_TEMPLATES: DraftTemplate[] = [
  // 1) Leave application (office)
  {
    id: 'leave-application-office',
    titleBn: 'ছুটির আবেদন (অফিস)',
    categoryBn: CATEGORY,
    descriptionBn: 'অফিসে ছুটি নেওয়ার জন্য আবেদনপত্র তৈরি করুন।',
    defaultDocType: 'official',
    defaultTone: 'formal',
    defaultStyle: 'none',
    outputFormat: 'letter',
    questions: [
      ...Q.recipientBlock,
      ...Q.senderBlock,
      {
        key: 'leaveReasonType',
        labelBn: 'ছুটির কারণ',
        inputType: 'select',
        required: true,
        optionsBn: ['অসুস্থতা', 'পারিবারিক কারণ', 'ভ্রমণ/ব্যক্তিগত কাজ', 'অন্যান্য'],
      },
      {
        key: 'leaveReasonDetails',
        labelBn: 'কারণ সম্পর্কে সংক্ষেপে লিখুন',
        inputType: 'textarea',
        required: true,
        placeholderBn: 'উদাহরণ: চিকিৎসকের পরামর্শে বিশ্রাম প্রয়োজন',
        showIf: { key: 'leaveReasonType', equals: 'অন্যান্য' },
      },
      { key: 'leaveStartDate', labelBn: 'ছুটি শুরুর তারিখ (ঐচ্ছিক)', inputType: 'date', required: false },
      { key: 'leaveEndDate', labelBn: 'ছুটি শেষের তারিখ (ঐচ্ছিক)', inputType: 'date', required: false },
      {
        key: 'leaveDays',
        labelBn: 'ছুটির দিনসংখ্যা (যদি তারিখ না দেন) (ঐচ্ছিক)',
        inputType: 'number',
        required: false,
        placeholderBn: 'উদাহরণ: ৩',
      },
      {
        key: 'handoverPerson',
        labelBn: 'অনুপস্থিতিতে দায়িত্বে থাকবেন (ঐচ্ছিক)',
        inputType: 'text',
        required: false,
        placeholderBn: 'উদাহরণ: সহকর্মীর নাম',
      },
      {
        key: 'contactDuringLeave',
        labelBn: 'ছুটিতে যোগাযোগ (ঐচ্ছিক)',
        inputType: 'text',
        required: false,
        placeholderBn: 'উদাহরণ: মোবাইল নম্বর/ইমেইল',
      },
    ],
  },

  // 2) General official application
  {
    id: 'official-application-general',
    titleBn: 'অফিসিয়াল আবেদনপত্র (সাধারণ)',
    categoryBn: CATEGORY,
    descriptionBn: 'কোনো অফিসিয়াল কাজ/অনুরোধের জন্য সাধারণ আবেদন লিখুন।',
    defaultDocType: 'official',
    defaultTone: 'formal',
    defaultStyle: 'none',
    outputFormat: 'letter',
    questions: [
      ...Q.recipientBlock,
      ...Q.senderBlock,
      {
        key: 'requestTopic',
        labelBn: 'আপনি কী বিষয়ে আবেদন/অনুরোধ করছেন?',
        inputType: 'text',
        required: true,
        placeholderBn: 'উদাহরণ: পরিচয়পত্র সংশোধন / ছাড়পত্র / সময় বৃদ্ধি',
      },
      {
        key: 'requestDetails',
        labelBn: 'বিস্তারিত (সংক্ষেপে)',
        inputType: 'textarea',
        required: true,
        placeholderBn: 'কেন প্রয়োজন, কী চান—সংক্ষেপে লিখুন',
      },
      {
        key: 'supportingInfo',
        labelBn: 'প্রাসঙ্গিক তথ্য/রেফারেন্স (ঐচ্ছিক)',
        inputType: 'textarea',
        required: false,
        placeholderBn: 'যেমন: আবেদন/ফাইল নম্বর, পূর্বের চিঠির তারিখ ইত্যাদি',
      },
      {
        key: 'requestedAction',
        labelBn: 'আপনার প্রত্যাশিত ব্যবস্থা/সমাধান (ঐচ্ছিক)',
        inputType: 'textarea',
        required: false,
        placeholderBn: 'যেমন: অনুমোদন/সংশোধন/সময় বৃদ্ধি',
      },
    ],
  },

  // 3) Official email (formal)
  {
    id: 'official-email',
    titleBn: 'অফিসিয়াল ইমেইল (Formal Email)',
    categoryBn: CATEGORY,
    descriptionBn: 'অফিসিয়াল ইমেইল লিখুন—বিষয়, ভদ্র সম্বোধন ও ক্লোজিংসহ।',
    defaultDocType: 'official',
    defaultTone: 'formal',
    defaultStyle: 'none',
    outputFormat: 'email',
    questions: [
      { key: 'emailTo', labelBn: 'প্রাপক (নাম/পদবি/প্রতিষ্ঠান) (ঐচ্ছিক)', inputType: 'text', required: false, placeholderBn: 'উদাহরণ: মানবসম্পদ বিভাগ / জনাব/জনাবা ...' },
      { key: 'emailSubject', labelBn: 'ইমেইলের বিষয় (Subject)', inputType: 'text', required: true, placeholderBn: 'উদাহরণ: মিটিং পুনঃনির্ধারণের অনুরোধ' },
      ...Q.senderBlock,
      { key: 'emailPurpose', labelBn: 'ইমেইলের উদ্দেশ্য', inputType: 'textarea', required: true, placeholderBn: 'কী জানাতে/চাইতে চান—সংক্ষেপে লিখুন' },
      { key: 'emailClosingNote', labelBn: 'শেষে অতিরিক্ত নোট (ঐচ্ছিক)', inputType: 'textarea', required: false, placeholderBn: 'যেমন: ধন্যবাদ/সহযোগিতা কামনা' },
      { key: 'attachments', labelBn: 'সংযুক্তি (ঐচ্ছিক)', inputType: 'text', required: false, placeholderBn: 'উদাহরণ: জীবনবৃত্তান্ত, কাগজপত্র' },
    ],
  },

  // 4) Notice/Announcement
  {
    id: 'notice-announcement',
    titleBn: 'নোটিশ / ঘোষণা',
    categoryBn: CATEGORY,
    descriptionBn: 'অফিস/স্কুল/কমিউনিটির জন্য সংক্ষিপ্ত নোটিশ লিখুন।',
    defaultDocType: 'official',
    defaultTone: 'formal',
    defaultStyle: 'none',
    outputFormat: 'notice',
    questions: [
      { key: 'noticeTitle', labelBn: 'নোটিশের শিরোনাম', inputType: 'text', required: true, placeholderBn: 'উদাহরণ: জরুরি নোটিশ' },
      { key: 'noticeAudience', labelBn: 'কার উদ্দেশ্যে (ঐচ্ছিক)', inputType: 'text', required: false, placeholderBn: 'উদাহরণ: সকল কর্মী/শিক্ষার্থী' },
      { key: 'noticeDate', labelBn: 'তারিখ (ঐচ্ছিক)', inputType: 'date', required: false },
      { key: 'noticeBody', labelBn: 'মূল বার্তা', inputType: 'textarea', required: true, placeholderBn: 'কি ঘটছে/কি নির্দেশনা—সংক্ষেপে' },
      { key: 'noticeLocation', labelBn: 'স্থান/লোকেশন (ঐচ্ছিক)', inputType: 'text', required: false, placeholderBn: 'উদাহরণ: অফিস কনফারেন্স রুম' },
      { key: 'noticeContact', labelBn: 'যোগাযোগ (ঐচ্ছিক)', inputType: 'text', required: false, placeholderBn: 'উদাহরণ: অফিস নম্বর/ইমেইল' },
      { key: 'noticeIssuer', labelBn: 'জারিকারী (ঐচ্ছিক)', inputType: 'text', required: false, placeholderBn: 'উদাহরণ: প্রশাসন' },
    ],
  },

  // 5) Quotation/Proposal (basic) - ID renamed to avoid clashes with shop/business templates
  {
    id: 'office-quotation-proposal-basic',
    titleBn: 'কোটেশন/প্রপোজাল (Basic)',
    categoryBn: CATEGORY,
    descriptionBn: 'সেবা/পণ্যের জন্য সংক্ষিপ্ত প্রস্তাব/কোটেশন লিখুন।',
    defaultDocType: 'official',
    defaultTone: 'formal',
    defaultStyle: 'none',
    outputFormat: 'proposal',
    questions: [
      ...Q.recipientBlock,
      ...Q.senderBlock,
      { key: 'offerWhat', labelBn: 'কী অফার করছেন (পণ্য/সেবা)', inputType: 'textarea', required: true, placeholderBn: 'সংক্ষেপে লিখুন' },
      { key: 'scope', labelBn: 'কাজের পরিধি/বিস্তারিত (ঐচ্ছিক)', inputType: 'textarea', required: false, placeholderBn: 'কী কী অন্তর্ভুক্ত থাকবে' },
      { key: 'price', labelBn: 'মূল্য/বাজেট (ঐচ্ছিক)', inputType: 'text', required: false, placeholderBn: 'উদাহরণ: ৫০,০০০ টাকা' },
      { key: 'timeline', labelBn: 'সময়কাল (ঐচ্ছিক)', inputType: 'text', required: false, placeholderBn: 'উদাহরণ: ৭ কর্মদিবস' },
      { key: 'validity', labelBn: 'অফারের মেয়াদ (ঐচ্ছিক)', inputType: 'text', required: false, placeholderBn: 'উদাহরণ: ১৫ দিন' },
      { key: 'terms', labelBn: 'শর্ত/ডেলিভারি (ঐচ্ছিক)', inputType: 'textarea', required: false },
    ],
  },

  // 6) Resignation Letter (ID standardized)
  {
    id: 'office-resignation-letter',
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
      { key: 'handover', labelBn: 'হ্যান্ডওভার/সহযোগিতা (ঐচ্ছিক)', inputType: 'textarea', required: false, placeholderBn: 'চলমান কাজ হস্তান্তর বিষয়ে সংক্ষেপে' },
    ],
  },

  // 7) Salary Certificate Request (ID standardized)
  {
    id: 'office-salary-cert-request',
    titleBn: 'বেতন প্রত্যায়নপত্রের আবেদন',
    categoryBn: CATEGORY,
    descriptionBn: 'ব্যাংক লোন বা ভিসার জন্য বেতন প্রত্যায়নপত্র চাওয়ার আবেদন।',
    defaultDocType: 'official',
    defaultTone: 'formal',
    defaultStyle: 'none',
    outputFormat: 'letter',
    questions: [
      ...Q.recipientBlock,
      ...Q.senderBlock,
      { key: 'purpose', labelBn: 'সনদের উদ্দেশ্য', inputType: 'textarea', required: true, placeholderBn: 'উদাহরণ: ব্যাংক লোন/ভিসা/ভাড়া বাসা' },
      { key: 'monthlySalary', labelBn: 'বর্তমান বেতন (ঐচ্ছিক)', inputType: 'text', required: false, placeholderBn: 'উদাহরণ: ৪০,০০০ টাকা' },
      { key: 'employeeId', labelBn: 'কর্মী আইডি (ঐচ্ছিক)', inputType: 'text', required: false, placeholderBn: 'উদাহরণ: E-1023' },
    ],
  },

  // 8) Appraisal/Promotion Request (ID standardized + select required)
  {
    id: 'office-appraisal-request',
    titleBn: 'বেতন বৃদ্ধি/পদোন্নতির আবেদন',
    categoryBn: CATEGORY,
    descriptionBn: 'কর্মদক্ষতা বিচার করে বেতন বৃদ্ধি বা পদোন্নতির অনুরোধ।',
    defaultDocType: 'official',
    defaultTone: 'formal',
    defaultStyle: 'none',
    outputFormat: 'letter',
    questions: [
      ...Q.recipientBlock,
      ...Q.senderBlock,
      { key: 'achievements', labelBn: 'বিগত সময়ের উল্লেখযোগ্য অর্জন', inputType: 'textarea', required: true, placeholderBn: 'ফলাফল/দায়িত্ব/প্রভাব উল্লেখ করুন' },
      {
        key: 'requestType',
        labelBn: 'কী চান?',
        inputType: 'select',
        required: true,
        optionsBn: ['বেতন বৃদ্ধি', 'পদোন্নতি', 'দুটোই'],
      },
      { key: 'reason', labelBn: 'কেন এই অনুরোধ করছেন (ঐচ্ছিক)', inputType: 'textarea', required: false, placeholderBn: 'সংক্ষেপে লিখুন' },
    ],
  },

  // 9) Meeting Minutes (Document) - NEW (matches approved list)
  {
    id: 'office-meeting-minutes',
    titleBn: 'মিটিং মিনিটস (Meeting Minutes)',
    categoryBn: CATEGORY,
    descriptionBn: 'মিটিংয়ের আলোচ্য বিষয়, সিদ্ধান্ত ও অ্যাকশন আইটেমসহ মিনিটস তৈরি করুন।',
    defaultDocType: 'official',
    defaultTone: 'formal',
    defaultStyle: 'none',
    outputFormat: 'notice',
    questions: [
      { key: 'meetingTitle', labelBn: 'মিটিংয়ের শিরোনাম/বিষয়', inputType: 'text', required: true, placeholderBn: 'উদাহরণ: সাপ্তাহিক অগ্রগতি মিটিং' },
      { key: 'meetingDate', labelBn: 'তারিখ (ঐচ্ছিক)', inputType: 'date', required: false },
      { key: 'meetingTime', labelBn: 'সময় (ঐচ্ছিক)', inputType: 'text', required: false, placeholderBn: 'উদাহরণ: সকাল ১১টা' },
      { key: 'attendees', labelBn: 'উপস্থিত সদস্য (ঐচ্ছিক)', inputType: 'textarea', required: false, placeholderBn: 'নামগুলো লিখুন' },
      { key: 'agenda', labelBn: 'আলোচ্য বিষয় (Agenda)', inputType: 'textarea', required: true },
      { key: 'decisions', labelBn: 'সিদ্ধান্তসমূহ', inputType: 'textarea', required: true },
      { key: 'actionItems', labelBn: 'অ্যাকশন আইটেম (ঐচ্ছিক)', inputType: 'textarea', required: false, placeholderBn: 'কে কী করবেন—সংক্ষেপে' },
      { key: 'preparedBy', labelBn: 'প্রস্তুতকারীর নাম/বিভাগ (ঐচ্ছিক)', inputType: 'text', required: false },
    ],
  },

  // 10) Meeting Minutes Wrap-up (Email) (ID standardized)
  {
    id: 'office-meeting-minutes-email',
    titleBn: 'মিটিং সারসংক্ষেপ (ইমেইল)',
    categoryBn: CATEGORY,
    descriptionBn: 'মিটিংয়ের পর সিদ্ধান্ত ও অ্যাকশন আইটেম শেয়ার করার ইমেইল।',
    defaultDocType: 'official',
    defaultTone: 'formal',
    defaultStyle: 'none',
    outputFormat: 'email',
    questions: [
      { key: 'emailTo', labelBn: 'প্রাপক (ঐচ্ছিক)', inputType: 'text', required: false, placeholderBn: 'উদাহরণ: টিম/সকল সদস্য' },
      { key: 'emailSubject', labelBn: 'ইমেইলের বিষয় (Subject)', inputType: 'text', required: true, placeholderBn: 'উদাহরণ: মিটিং সারসংক্ষেপ' },
      ...Q.senderBlock,
      { key: 'meetingName', labelBn: 'মিটিংয়ের নাম/বিষয়', inputType: 'text', required: true },
      { key: 'date', labelBn: 'তারিখ (ঐচ্ছিক)', inputType: 'date', required: false },
      { key: 'decisions', labelBn: 'গৃহীত সিদ্ধান্তসমূহ', inputType: 'textarea', required: true },
      { key: 'actionItems', labelBn: 'পরবর্তী পদক্ষেপ (Action Items) (ঐচ্ছিক)', inputType: 'textarea', required: false },
    ],
  },

  // 11) Business Collaboration Proposal (Follow-up) (ID standardized)
  {
    id: 'office-business-collab-followup',
    titleBn: 'ব্যবসায়িক পার্টনারশিপ ফলো-আপ (ইমেইল)',
    categoryBn: CATEGORY,
    descriptionBn: 'পূর্বের আলোচনার ভিত্তিতে পার্টনারশিপ/কোলাবোরেশন ফলো-আপ ইমেইল।',
    defaultDocType: 'official',
    defaultTone: 'formal',
    defaultStyle: 'none',
    outputFormat: 'email',
    questions: [
      { key: 'emailTo', labelBn: 'প্রাপক (ঐচ্ছিক)', inputType: 'text', required: false, placeholderBn: 'উদাহরণ: জনাব/জনাবা ... / Sales Team' },
      { key: 'emailSubject', labelBn: 'ইমেইলের বিষয় (Subject)', inputType: 'text', required: true, placeholderBn: 'উদাহরণ: পার্টনারশিপ ফলো-আপ' },
      ...Q.senderBlock,
      { key: 'partnerName', labelBn: 'পার্টনারের নাম/প্রতিষ্ঠান', inputType: 'text', required: true, placeholderBn: 'উদাহরণ: ABC Company' },
      { key: 'prevContext', labelBn: 'পূর্বের আলোচনার প্রসঙ্গ', inputType: 'textarea', required: true, placeholderBn: 'কবে/কোথায় আলোচনা হয়েছে—সংক্ষেপে' },
      { key: 'nextSteps', labelBn: 'প্রস্তাবিত পরবর্তী ধাপ', inputType: 'textarea', required: true, placeholderBn: 'কী করতে চান—সংক্ষেপে' },
    ],
  },

  // 12) Office Memo / Note
  {
    id: 'office-memo-note',
    titleBn: 'মেমো / অফিস নোট',
    categoryBn: CATEGORY,
    descriptionBn: 'অভ্যন্তরীণ যোগাযোগের জন্য সংক্ষিপ্ত মেমো বা অফিস নোট।',
    defaultDocType: 'official',
    defaultTone: 'formal',
    defaultStyle: 'none',
    outputFormat: 'notice',
    questions: [
      { key: 'memoTo', labelBn: 'প্রাপক (To)', inputType: 'text', required: true, placeholderBn: 'উদাহরণ: সকল কর্মী' },
      { key: 'memoFrom', labelBn: 'প্রেরক (From)', inputType: 'text', required: true, placeholderBn: 'উদাহরণ: প্রশাসন' },
      { key: 'memoDate', labelBn: 'তারিখ (ঐচ্ছিক)', inputType: 'date', required: false },
      { key: 'memoRef', labelBn: 'রেফারেন্স/মেমো নং (ঐচ্ছিক)', inputType: 'text', required: false, placeholderBn: 'উদাহরণ: Memo-12/2026' },
      { key: 'memoSubject', labelBn: 'বিষয়', inputType: 'text', required: true },
      { key: 'memoBody', labelBn: 'মূল বার্তা', inputType: 'textarea', required: true },
    ],
  },

  // 13) Weekly Progress Report
  {
    id: 'office-weekly-progress-report',
    titleBn: 'কাজের অগ্রগতি রিপোর্ট (Weekly update)',
    categoryBn: CATEGORY,
    descriptionBn: 'সাপ্তাহিক কাজের সারসংক্ষেপ ও অগ্রগতি রিপোর্ট।',
    defaultDocType: 'official',
    defaultTone: 'formal',
    defaultStyle: 'none',
    outputFormat: 'proposal',
    questions: [
      ...Q.senderBlock,
      { key: 'reportingPeriod', labelBn: 'রিপোর্টিং পিরিয়ড', inputType: 'text', required: true, placeholderBn: 'উদাহরণ: ১০-১৬ ফেব্রুয়ারি' },
      { key: 'tasksDone', labelBn: 'সম্পন্ন কাজসমূহ', inputType: 'textarea', required: true },
      { key: 'pendingTasks', labelBn: 'চলমান/বাকি কাজসমূহ', inputType: 'textarea', required: true },
      { key: 'challenges', labelBn: 'চ্যালেঞ্জ বা সমস্যা (ঐচ্ছিক)', inputType: 'textarea', required: false },
      { key: 'supportNeeded', labelBn: 'সহযোগিতা/রিসোর্স প্রয়োজন (ঐচ্ছিক)', inputType: 'textarea', required: false },
    ],
  },

  // 14) Deadline Extension Request
  {
    id: 'office-deadline-extension-request',
    titleBn: 'সময় বাড়ানোর অনুরোধ (Deadline extension)',
    categoryBn: CATEGORY,
    descriptionBn: 'কোনো নির্দিষ্ট টাস্ক বা প্রজেক্টের সময় বাড়ানোর জন্য অফিশিয়াল অনুরোধ।',
    defaultDocType: 'official',
    defaultTone: 'formal',
    defaultStyle: 'none',
    outputFormat: 'letter',
    questions: [
      ...Q.recipientBlock,
      ...Q.senderBlock,
      { key: 'projectTask', labelBn: 'টাস্ক/প্রজেক্টের নাম', inputType: 'text', required: true, placeholderBn: 'উদাহরণ: রিপোর্ট সাবমিশন' },
      { key: 'oldDeadline', labelBn: 'আগের ডেডলাইন (ঐচ্ছিক)', inputType: 'date', required: false },
      { key: 'newDeadline', labelBn: 'নতুন ডেডলাইন', inputType: 'date', required: true },
      { key: 'reason', labelBn: 'সময় বৃদ্ধির কারণ', inputType: 'textarea', required: true, placeholderBn: 'সংক্ষেপে লিখুন' },
    ],
  },

  // 15) Procurement Request
  {
    id: 'office-procurement-request',
    titleBn: 'রিসোর্স/প্রোকিউরমেন্ট রিকোয়েস্ট',
    categoryBn: CATEGORY,
    descriptionBn: 'অফিসিয়াল জিনিসপত্র বা রিসোর্স ক্রয়ের জন্য রিকোয়েস্ট।',
    defaultDocType: 'official',
    defaultTone: 'formal',
    defaultStyle: 'none',
    outputFormat: 'letter',
    questions: [
      ...Q.recipientBlock,
      ...Q.senderBlock,
      { key: 'itemNeeded', labelBn: 'প্রয়োজনীয় জিনিসপত্রের নাম', inputType: 'textarea', required: true, placeholderBn: 'আইটেম লিস্ট লিখুন' },
      { key: 'quantity', labelBn: 'পরিমাণ (ঐচ্ছিক)', inputType: 'text', required: false, placeholderBn: 'উদাহরণ: ২টি/৫টি' },
      { key: 'justification', labelBn: 'কেন প্রয়োজন', inputType: 'textarea', required: true, placeholderBn: 'কাজের প্রয়োজন/কারণ লিখুন' },
      { key: 'approxBudget', labelBn: 'সম্ভাব্য বাজেট (ঐচ্ছিক)', inputType: 'text', required: false, placeholderBn: 'উদাহরণ: ২০,০০০ টাকা' },
      { key: 'neededBy', labelBn: 'কবে প্রয়োজন (ঐচ্ছিক)', inputType: 'date', required: false },
    ],
  },

  // 16) Reimbursement Application
  {
    id: 'office-reimbursement-application',
    titleBn: 'খরচ বিল/রিইম্বার্সমেন্ট আবেদন',
    categoryBn: CATEGORY,
    descriptionBn: 'অফিসিয়াল কাজে ব্যক্তিগত খরচ ফেরতের জন্য বিল আবেদন।',
    defaultDocType: 'official',
    defaultTone: 'formal',
    defaultStyle: 'none',
    outputFormat: 'letter',
    questions: [
      ...Q.recipientBlock,
      ...Q.senderBlock,
      { key: 'expenseDetails', labelBn: 'খরচের বিবরণ', inputType: 'textarea', required: true, placeholderBn: 'তারিখ/খাত/পরিমাণ লিখুন' },
      { key: 'totalAmount', labelBn: 'মোট টাকার পরিমাণ', inputType: 'number', required: true, placeholderBn: 'উদাহরণ: ১৫০০' },
      { key: 'paymentMethod', labelBn: 'ফেরত নেওয়ার মাধ্যম (ঐচ্ছিক)', inputType: 'text', required: false, placeholderBn: 'উদাহরণ: ব্যাংক/বিকাশ' },
      { key: 'attachments', labelBn: 'সংযুক্ত ভাউচার/রশিদ (ঐচ্ছিক)', inputType: 'text', required: false, placeholderBn: 'উদাহরণ: রশিদ নম্বর/ফাইল' },
    ],
  },

  // 17) Meeting Agenda (Report format)
  {
    id: 'office-meeting-agenda',
    titleBn: 'মিটিং এজেন্ডা (Agenda)',
    categoryBn: CATEGORY,
    descriptionBn: 'মিটিংয়ের আলোচ্য সূচি বা এজেন্ডা সাজিয়ে লিখুন।',
    defaultDocType: 'official',
    defaultTone: 'professional',
    defaultStyle: 'none',
    outputFormat: 'report',
    questions: [
      { key: 'meetingTitle', labelBn: 'মিটিংয়ের শিরোনাম', inputType: 'text', required: true, placeholderBn: 'উদাহরণ: Monthly Planning Meeting' },
      { key: 'dateAndTime', labelBn: 'তারিখ ও সময়', inputType: 'text', required: true },
      { key: 'location', labelBn: 'স্থান/লিঙ্ক', inputType: 'text', required: true, placeholderBn: 'উদাহরণ: Conference Room / Zoom link' },
      { key: 'objectives', labelBn: 'মিটিংয়ের মূল উদ্দেশ্য', inputType: 'textarea', required: true },
      { key: 'agendaItems', labelBn: 'আলোচ্য বিষয়সমূহ (Agenda)', inputType: 'textarea', required: true, placeholderBn: 'পয়েন্ট আকারে লিখুন' },
    ],
  },

  // 18) SOP / Process Document (Policy format)
  {
    id: 'office-sop-process-doc',
    titleBn: 'এসওপি/প্রসেস ডকুমেন্ট (SOP)',
    categoryBn: CATEGORY,
    descriptionBn: 'কোনো কাজের ধাপ বা Standard Operating Procedure (SOP) লিখুন।',
    defaultDocType: 'official',
    defaultTone: 'formal',
    defaultStyle: 'none',
    outputFormat: 'policy',
    questions: [
      { key: 'processTitle', labelBn: 'প্রসেস/এসওপি এর নাম', inputType: 'text', required: true, placeholderBn: 'উদাহরণ: Employee Onboarding SOP' },
      { key: 'purpose', labelBn: 'উদ্দেশ্য', inputType: 'textarea', required: true, placeholderBn: 'কেন এই প্রসেসটি করা হচ্ছে' },
      { key: 'scope', labelBn: 'কারা এর আওতাভুক্ত', inputType: 'text', required: true, placeholderBn: 'উদাহরণ: সকল নতুন কর্মী' },
      { key: 'steps', labelBn: 'কাজের ধাপসমূহ (Steps)', inputType: 'textarea', required: true, placeholderBn: '১, ২, ৩... করে ধাপগুলো লিখুন' },
    ],
  },

  // 19) Leave Policy (Policy format)
  {
    id: 'office-policy-leave',
    titleBn: 'ছুটি নীতিমালা (Leave Policy)',
    categoryBn: CATEGORY,
    descriptionBn: 'কর্মীদের জন্য কোম্পানির ছুটির নিয়মাবলি বা নীতিমালা।',
    defaultDocType: 'official',
    defaultTone: 'formal',
    defaultStyle: 'none',
    outputFormat: 'policy',
    questions: [
      { key: 'companyName', labelBn: 'কোম্পানির নাম', inputType: 'text', required: true },
      { key: 'leaveTypes', labelBn: 'ছুটির ধরন ও পরিমাণ', inputType: 'textarea', required: true, placeholderBn: 'উদাহরণ: Sick Leave - 14 days, Casual Leave - 10 days' },
      { key: 'rules', labelBn: 'আবেদনের নিয়ম ও শর্তাবলী', inputType: 'textarea', required: true, placeholderBn: 'কতদিন আগে জানাতে হবে, প্রমাণ ইত্যাদি' },
    ],
  },

  // 20) Remote Work Policy (Policy format)
  {
    id: 'office-policy-remote-work',
    titleBn: 'রিমোট ওয়ার্ক নীতিমালা (Remote Work Policy)',
    categoryBn: CATEGORY,
    descriptionBn: 'রিমোট বা ওয়ার্ক ফ্রম হোম সংক্রান্ত কোম্পানির নীতিমালা।',
    defaultDocType: 'official',
    defaultTone: 'formal',
    defaultStyle: 'none',
    outputFormat: 'policy',
    questions: [
      { key: 'companyName', labelBn: 'কোম্পানির নাম', inputType: 'text', required: true },
      { key: 'eligibility', labelBn: 'কারা এই সুবিধা পাবেন?', inputType: 'textarea', required: true, placeholderBn: 'উদাহরণ: টেক টিম, সপ্তাহে ২ দিন' },
      { key: 'workingHours', labelBn: 'কাজের সময়সীমা ও যোগাযোগ', inputType: 'textarea', required: true, placeholderBn: 'উদাহরণ: সকাল ১০টা থেকে সন্ধ্যা ৬টা, ইমেইলে যোগাযোগ' },
      { key: 'guidelines', labelBn: 'অন্যান্য শর্ত বা নিয়মাবলী', inputType: 'textarea', required: true, placeholderBn: 'সিকিউরিটি, প্রোডাক্টিভিটি নিয়ম' },
    ],
  },

  // 21) Project Plan Basic (Report format)
  {
    id: 'office-project-plan-basic',
    titleBn: 'প্রজেক্ট প্ল্যান (Basic)',
    categoryBn: CATEGORY,
    descriptionBn: 'কোনো নতুন প্রজেক্টের প্রাথমিক পরিকল্পনা বা রূপরেখা।',
    defaultDocType: 'official',
    defaultTone: 'professional',
    defaultStyle: 'none',
    outputFormat: 'report',
    questions: [
      { key: 'projectName', labelBn: 'প্রজেক্টের নাম', inputType: 'text', required: true },
      { key: 'objectives', labelBn: 'উদ্দেশ্য বা লক্ষ্য', inputType: 'textarea', required: true },
      { key: 'timeline', labelBn: 'সম্ভাব্য সময়সীমা (Timeline)', inputType: 'text', required: true, placeholderBn: 'উদাহরণ: ১ মাস / ৩ মাস' },
      { key: 'keyDeliverables', labelBn: 'মূল আউটপুট বা ডেলিভারেবলস', inputType: 'textarea', required: true, placeholderBn: 'কী কী কাজ শেষে জমা দেওয়া হবে' },
    ],
  },

  // 22) Monthly Status Report (Report format)
  {
    id: 'office-monthly-status-report',
    titleBn: 'মাসিক অগ্রগতি রিপোর্ট (Monthly Status Report)',
    categoryBn: CATEGORY,
    descriptionBn: 'টিম বা প্রজেক্টের মাসব্যাপী কাজের অগ্রগতি প্রতিবেদন।',
    defaultDocType: 'official',
    defaultTone: 'formal',
    defaultStyle: 'none',
    outputFormat: 'report',
    questions: [
      { key: 'monthName', labelBn: 'মাসের নাম ও সাল', inputType: 'text', required: true, placeholderBn: 'উদাহরণ: জানুয়ারি ২0২৬' },
      { key: 'teamName', labelBn: 'টিম/ডিপার্টমেন্টের নাম', inputType: 'text', required: true },
      { key: 'achievements', labelBn: 'এই মাসের মূল অর্জনসমূহ', inputType: 'textarea', required: true },
      { key: 'challenges', labelBn: 'যেসব সমস্যা বা বাধা ছিল', inputType: 'textarea', required: false },
      { key: 'nextMonthGoals', labelBn: 'আগামী মাসের লক্ষ্য', inputType: 'textarea', required: true },
    ],
  },

  // 23) Incident Report (Report format)
  {
    id: 'office-incident-report',
    titleBn: 'ইনসিডেন্ট রিপোর্ট (Incident Report)',
    categoryBn: CATEGORY,
    descriptionBn: 'অফিসে কোনো অনাকাঙ্ক্ষিত ঘটনা বা দুর্ঘটনার আনুষ্ঠানিক প্রতিবেদন।',
    defaultDocType: 'official',
    defaultTone: 'formal',
    defaultStyle: 'none',
    outputFormat: 'report',
    questions: [
      { key: 'incidentTime', labelBn: 'ঘটনার তারিখ ও সময়', inputType: 'text', required: true },
      { key: 'location', labelBn: 'ঘটনার স্থান', inputType: 'text', required: true },
      { key: 'description', labelBn: 'ঘটনার পূর্ণ বিবরণ', inputType: 'textarea', required: true, placeholderBn: 'কী ঘটেছিল বিস্তারিত লিখুন' },
      { key: 'actionTaken', labelBn: 'তাত্ক্ষণিক কী ব্যবস্থা নেওয়া হয়েছে?', inputType: 'textarea', required: true },
    ],
  },

  // 24) Handover Note (Report format)
  {
    id: 'office-handover-note',
    titleBn: 'কাজ হস্তান্তর নোট (Handover Note)',
    categoryBn: CATEGORY,
    descriptionBn: 'ছুটিতে যাওয়া বা চাকরি ছাড়ার সময় দায়িত্ব হস্তান্তরের দলিল।',
    defaultDocType: 'official',
    defaultTone: 'formal',
    defaultStyle: 'none',
    outputFormat: 'report',
    questions: [
      { key: 'relievingPerson', labelBn: 'যাকে দায়িত্ব বুঝিয়ে দিচ্ছেন', inputType: 'text', required: true },
      { key: 'currentProjects', labelBn: 'চলমান প্রজেক্ট ও সেগুলোর অবস্থা', inputType: 'textarea', required: true },
      { key: 'pendingTasks', labelBn: 'যেসব কাজ বাকি আছে', inputType: 'textarea', required: true },
      { key: 'documentsLogs', labelBn: 'ফাইল, পাসওয়ার্ড বা গুরুত্বপূর্ণ তথ্যের অবস্থান', inputType: 'textarea', required: true },
    ],
  },

  // 25) Training / Workshop Report (Report format)
  {
    id: 'office-training-report',
    titleBn: 'ট্রেনিং/ওয়ার্কশপ রিপোর্ট',
    categoryBn: CATEGORY,
    descriptionBn: 'কোনো ট্রেনিং বা ওয়ার্কশপে অংশ নেওয়ার পর তার পর্যালোচনা প্রতিবেদন।',
    defaultDocType: 'official',
    defaultTone: 'professional',
    defaultStyle: 'none',
    outputFormat: 'report',
    questions: [
      { key: 'trainingName', labelBn: 'ট্রেনিং/ওয়ার্কশপের নাম', inputType: 'text', required: true },
      { key: 'dates', labelBn: 'তারিখ ও সময়কাল', inputType: 'text', required: true },
      { key: 'keyLearnings', labelBn: 'কী কী শিখেছেন (Key Learnings)', inputType: 'textarea', required: true },
      { key: 'feedback', labelBn: 'মতামত বা ফিডব্যাক', inputType: 'textarea', required: false, placeholderBn: 'কেমন ছিল, আর কী হতে পারত' },
    ],
  },

  // 26) Executive Summary (Report format)
  {
    id: 'office-executive-summary',
    titleBn: 'এক্সিকিউটিভ সামারি (Executive Summary)',
    categoryBn: CATEGORY,
    descriptionBn: 'কোনো বড় প্রজেক্ট, প্রস্তাবনা বা রিপোর্টের সংক্ষিপ্ত এক্সিকিউটিভ সামারি।',
    defaultDocType: 'official',
    defaultTone: 'formal',
    defaultStyle: 'none',
    outputFormat: 'report',
    questions: [
      { key: 'documentTitle', labelBn: 'মূল প্রজেক্ট/ডকুমেন্টের নাম', inputType: 'text', required: true },
      { key: 'problemBackground', labelBn: 'সমস্যা বা প্রেক্ষাপট সংক্ষেপে', inputType: 'textarea', required: true },
      { key: 'solutionProposed', labelBn: 'প্রস্তাবিত সমাধান বা মূল বিষয়', inputType: 'textarea', required: true },
      { key: 'expectedOutcome', labelBn: 'প্রত্যাশিত ফলাফল বা লাভ', inputType: 'textarea', required: true },
    ],
  },
];