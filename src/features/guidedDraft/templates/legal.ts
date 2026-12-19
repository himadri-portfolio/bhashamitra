// src/features/guidedDraft/templates/legal.ts
import { DraftTemplate, Q } from './base';

const CATEGORY: DraftTemplate['categoryBn'] = 'আইনি/লিগ্যাল';

// UI-তেও disclaimer/confirm আছে—তারপরও template description-এ draft note রাখা হলো
const DRAFT_NOTE = 'এটি একটি খসড়া (draft)। আইনি ব্যবহারের আগে যাচাই করুন।';

export const LEGAL_TEMPLATES: DraftTemplate[] = [
  // 1) Legal Notice (Draft)
  {
    id: 'legal-notice',
    titleBn: 'লিগ্যাল নোটিশ (Legal Notice)',
    categoryBn: CATEGORY,
    descriptionBn: `পাওনা টাকা বা আইনি বিরোধের জন্য উকিল নোটিশের খসড়া। ${DRAFT_NOTE}`,
    defaultDocType: 'official',
    defaultTone: 'formal',
    defaultStyle: 'none',
    outputFormat: 'letter',
    questions: [
      ...Q.recipientBlock,
      ...Q.senderBlock,
      { key: 'lawyerName', labelBn: 'আইনজীবীর নাম (ঐচ্ছিক)', inputType: 'text', required: false, placeholderBn: 'উদাহরণ: অ্যাডভোকেট ...' },
      { key: 'lawyerChamber', labelBn: 'চেম্বার/ঠিকানা (ঐচ্ছিক)', inputType: 'textarea', required: false },
      { key: 'noticeTopic', labelBn: 'নোটিশের মূল বিষয়', inputType: 'textarea', required: true, placeholderBn: 'উদাহরণ: পাওনা টাকা আদায় / চুক্তি লঙ্ঘন' },
      { key: 'facts', labelBn: 'সংক্ষিপ্ত ঘটনা/পটভূমি (ঐচ্ছিক)', inputType: 'textarea', required: false, placeholderBn: 'কী ঘটেছে—সংক্ষেপে' },
      { key: 'demand', labelBn: 'আপনার দাবি/প্রত্যাশা', inputType: 'textarea', required: true, placeholderBn: 'উদাহরণ: টাকা পরিশোধ/চুক্তি অনুযায়ী কাজ সম্পন্ন' },
      { key: 'deadline', labelBn: 'কতো দিনের মধ্যে জবাব/কার্যকর করতে হবে?', inputType: 'text', required: true, placeholderBn: 'উদাহরণ: ৭ কর্মদিবস' },
      { key: 'attachments', labelBn: 'সংযুক্তি (ঐচ্ছিক)', inputType: 'text', required: false, placeholderBn: 'উদাহরণ: চুক্তিপত্র/রশিদ/নোটিশ কপি' },
    ],
  },

  // 2) Rent Agreement (Basic Draft)
  {
    id: 'rent-agreement',
    titleBn: 'বাসা ভাড়ার চুক্তিপত্র (Basic)',
    categoryBn: CATEGORY,
    descriptionBn: `বাসা বা দোকান ভাড়ার প্রাথমিক চুক্তিনামা। ${DRAFT_NOTE}`,
    defaultDocType: 'official',
    defaultTone: 'formal',
    defaultStyle: 'none',
    outputFormat: 'letter',
    questions: [
      { key: 'ownerName', labelBn: 'বাড়ির মালিকের নাম', inputType: 'text', required: true, placeholderBn: 'উদাহরণ: মোঃ ...' },
      { key: 'ownerAddress', labelBn: 'মালিকের ঠিকানা (ঐচ্ছিক)', inputType: 'textarea', required: false },
      { key: 'tenantName', labelBn: 'ভাড়াটিয়ার নাম', inputType: 'text', required: true, placeholderBn: 'উদাহরণ: মোঃ ...' },
      { key: 'tenantAddress', labelBn: 'ভাড়াটিয়ার ঠিকানা (ঐচ্ছিক)', inputType: 'textarea', required: false },
      {
        key: 'propertyType',
        labelBn: 'সম্পত্তির ধরণ',
        inputType: 'select',
        required: true,
        optionsBn: ['বাসা', 'দোকান/অফিস', 'অন্যান্য'],
      },
      { key: 'propertyAddress', labelBn: 'ভাড়াকৃত স্থানের ঠিকানা', inputType: 'textarea', required: true },
      { key: 'rentAmount', labelBn: 'মাসিক ভাড়া (টাকায়)', inputType: 'number', required: true, placeholderBn: 'উদাহরণ: ১৫০০০' },
      { key: 'advanceAmount', labelBn: 'অগ্রিম জামানত/সিকিউরিটি (টাকায়)', inputType: 'number', required: true, placeholderBn: 'উদাহরণ: ৩০০০০' },
      { key: 'startDate', labelBn: 'চুক্তি শুরুর তারিখ', inputType: 'date', required: true },
      { key: 'term', labelBn: 'চুক্তির মেয়াদ (ঐচ্ছিক)', inputType: 'text', required: false, placeholderBn: 'উদাহরণ: ১১ মাস / ১ বছর' },
      { key: 'utilityBill', labelBn: 'ইউটিলিটি বিল কার দায়িত্বে? (ঐচ্ছিক)', inputType: 'text', required: false, placeholderBn: 'উদাহরণ: ভাড়াটিয়া' },
      { key: 'noticePeriod', labelBn: 'চুক্তি বাতিলের নোটিশ (ঐচ্ছিক)', inputType: 'text', required: false, placeholderBn: 'উদাহরণ: ১ মাস আগে' },
      { key: 'witness', labelBn: 'সাক্ষী (ঐচ্ছিক)', inputType: 'text', required: false, placeholderBn: 'উদাহরণ: ২ জন সাক্ষীর নাম' },
    ],
  },

  // 3) General Affidavit (Draft)
  {
    id: 'general-affidavit',
    titleBn: 'হলফনামা / এফিডেভিট (সাধারণ)',
    categoryBn: CATEGORY,
    descriptionBn: `নাম সংশোধন বা তথ্য ঘোষণার জন্য সাধারণ হলফনামা (খসড়া)। ${DRAFT_NOTE}`,
    defaultDocType: 'official',
    defaultTone: 'formal',
    defaultStyle: 'none',
    outputFormat: 'letter',
    questions: [
      ...Q.senderBlock,
      {
        key: 'affidavitType',
        labelBn: 'কিসের হলফনামা?',
        inputType: 'select',
        required: true,
        optionsBn: ['নাম সংশোধন', 'ঠিকানা ঘোষণা', 'বৈবাহিক অবস্থা', 'অন্যান্য'],
      },
      { key: 'currentInfo', labelBn: 'বর্তমান তথ্য (যা ভুল/আগের তথ্য)', inputType: 'textarea', required: true },
      { key: 'correctInfo', labelBn: 'সঠিক তথ্য (যা হবে)', inputType: 'textarea', required: true },
      { key: 'place', labelBn: 'স্থান (ঐচ্ছিক)', inputType: 'text', required: false, placeholderBn: 'উদাহরণ: ঢাকা' },
      { key: 'affidavitDate', labelBn: 'তারিখ (ঐচ্ছিক)', inputType: 'date', required: false },
      { key: 'idProof', labelBn: 'পরিচয়পত্র/প্রমাণ (ঐচ্ছিক)', inputType: 'text', required: false, placeholderBn: 'উদাহরণ: NID/জন্মনিবন্ধন' },
    ],
  },

  // 4) Complaint to Authority (Draft)
  {
    id: 'legal-complaint-to-authority',
    titleBn: 'সাধারণ অভিযোগপত্র (কর্তৃপক্ষের কাছে)',
    categoryBn: CATEGORY,
    descriptionBn: `পৌরসভা, থানা বা অন্য কোনো কর্তৃপক্ষের কাছে সাধারণ অভিযোগপত্রের খসড়া। ${DRAFT_NOTE}`,
    defaultDocType: 'official',
    defaultTone: 'formal',
    defaultStyle: 'none',
    outputFormat: 'letter',
    questions: [
      ...Q.recipientBlock,
      ...Q.senderBlock,
      { key: 'complaintTopic', labelBn: 'অভিযোগের বিষয়', inputType: 'text', required: true, placeholderBn: 'উদাহরণ: হয়রানি/জমি সংক্রান্ত/সেবা সংক্রান্ত' },
      { key: 'incidentDate', labelBn: 'ঘটনার তারিখ (ঐচ্ছিক)', inputType: 'date', required: false },
      { key: 'incidentPlace', labelBn: 'ঘটনার স্থান (ঐচ্ছিক)', inputType: 'text', required: false },
      { key: 'details', labelBn: 'অভিযোগের বিস্তারিত', inputType: 'textarea', required: true },
      { key: 'requestedAction', labelBn: 'কর্তৃপক্ষের কাছে আপনার অনুরোধ/প্রার্থনা', inputType: 'textarea', required: true, placeholderBn: 'উদাহরণ: তদন্ত/ব্যবস্থা গ্রহণ/সেবা প্রদান' },
    ],
  },

  // 5) GD / General Complaint (Police) (Draft)
  {
    id: 'legal-gd-general-complaint',
    titleBn: 'থানায় লিখিত অভিযোগ/জিডি (General complaint)',
    categoryBn: CATEGORY,
    descriptionBn: `থানায় সাধারণ ডায়েরি/অভিযোগপত্রের খসড়া। ${DRAFT_NOTE}`,
    defaultDocType: 'official',
    defaultTone: 'formal',
    defaultStyle: 'none',
    outputFormat: 'letter',
    questions: [
      ...Q.senderBlock,
      { key: 'policeStation', labelBn: 'থানার নাম/ঠিকানা', inputType: 'text', required: true, placeholderBn: 'উদাহরণ: মিরপুর থানা, ঢাকা' },
      { key: 'incidentDate', labelBn: 'ঘটনার তারিখ/সময় (ঐচ্ছিক)', inputType: 'text', required: false, placeholderBn: 'উদাহরণ: ১২/০২/২০২৬ সন্ধ্যা ৭টা' },
      { key: 'incidentPlace', labelBn: 'ঘটনার স্থান (ঐচ্ছিক)', inputType: 'text', required: false, placeholderBn: 'উদাহরণ: বাসা/রাস্তা/দোকান' },
      { key: 'incidentDetails', labelBn: 'ঘটনার বিবরণ (কী হয়েছে, কখন, কোথায়)', inputType: 'textarea', required: true },
      { key: 'demand', labelBn: 'থানার কাছে আপনার চাওয়া', inputType: 'textarea', required: true, placeholderBn: 'উদাহরণ: জিডি গ্রহণ/তদন্ত/আইনি ব্যবস্থা' },
      { key: 'witness', labelBn: 'সাক্ষী (ঐচ্ছিক)', inputType: 'text', required: false },
    ],
  },

  // 6) Consumer Rights Complaint (Draft)
  {
    id: 'legal-consumer-rights-complaint',
    titleBn: 'ভোক্তা অধিকার অভিযোগ',
    categoryBn: CATEGORY,
    descriptionBn: `পণ্য বা সেবা নিয়ে ভোক্তা অধিকার সংরক্ষণ অধিদপ্তরে অভিযোগপত্রের খসড়া। ${DRAFT_NOTE}`,
    defaultDocType: 'official',
    defaultTone: 'formal',
    defaultStyle: 'none',
    outputFormat: 'letter',
    questions: [
      ...Q.senderBlock,
      { key: 'shopName', labelBn: 'দোকান/প্রতিষ্ঠানের নাম', inputType: 'text', required: true },
      { key: 'productOrService', labelBn: 'পণ্য/সেবার নাম (ঐচ্ছিক)', inputType: 'text', required: false },
      { key: 'purchaseDate', labelBn: 'ক্রয়ের তারিখ (ঐচ্ছিক)', inputType: 'date', required: false },
      { key: 'amount', labelBn: 'মূল্য/ক্ষতির পরিমাণ (ঐচ্ছিক)', inputType: 'text', required: false, placeholderBn: 'উদাহরণ: ৫,০০০ টাকা' },
      { key: 'complaintReason', labelBn: 'অভিযোগের কারণ', inputType: 'textarea', required: true },
      { key: 'desiredResolution', labelBn: 'আপনার প্রত্যাশিত সমাধান', inputType: 'textarea', required: true, placeholderBn: 'উদাহরণ: টাকা ফেরত/পণ্য পরিবর্তন/ক্ষতিপূরণ' },
      { key: 'proof', labelBn: 'সংযুক্ত প্রমাণাদি (ঐচ্ছিক)', inputType: 'text', required: false, placeholderBn: 'উদাহরণ: রশিদ/ছবি/চ্যাট স্ক্রিনশট' },
    ],
  },

  // 7) Legal Notice Basic Structure (Draft)
  {
    id: 'legal-notice-basic-structure',
    titleBn: 'আইনি নোটিশ (basic structure)',
    categoryBn: CATEGORY,
    descriptionBn: `যে কোনো আইনি বিষয়ের জন্য সাধারণ নোটিশের কাঠামো। ${DRAFT_NOTE}`,
    defaultDocType: 'official',
    defaultTone: 'formal',
    defaultStyle: 'none',
    outputFormat: 'letter',
    questions: [
      ...Q.recipientBlock,
      ...Q.senderBlock,
      { key: 'noticeTopic', labelBn: 'নোটিশের মূল বিষয়', inputType: 'textarea', required: true },
      { key: 'facts', labelBn: 'সংক্ষিপ্ত ঘটনা/বিবরণ', inputType: 'textarea', required: true },
      { key: 'demand', labelBn: 'আপনার দাবি', inputType: 'textarea', required: true },
      { key: 'deadline', labelBn: 'সময়সীমা', inputType: 'text', required: true, placeholderBn: 'উদাহরণ: ৭ দিন / ১৫ দিন' },
      { key: 'consequence', labelBn: 'সময়সীমার মধ্যে না মানলে কী করবেন (ঐচ্ছিক)', inputType: 'textarea', required: false, placeholderBn: 'উদাহরণ: আইনগত ব্যবস্থা গ্রহণ' },
    ],
  },

  // 8) Court Application (General) (Draft)
  {
    id: 'legal-court-application-general',
    titleBn: 'আদালতে আবেদন (সাধারণ)',
    categoryBn: CATEGORY,
    descriptionBn: `আদালতে কোনো সাধারণ প্রার্থনা/আবেদনপত্রের খসড়া। ${DRAFT_NOTE}`,
    defaultDocType: 'official',
    defaultTone: 'formal',
    defaultStyle: 'none',
    outputFormat: 'letter',
    questions: [
      { key: 'courtName', labelBn: 'মাননীয় আদালতের নাম', inputType: 'text', required: true, placeholderBn: 'উদাহরণ: মাননীয় ... আদালত, ঢাকা' },
      { key: 'caseNo', labelBn: 'মামলা নম্বর (যদি থাকে) (ঐচ্ছিক)', inputType: 'text', required: false },
      ...Q.senderBlock,
      { key: 'facts', labelBn: 'ঘটনার বিবরণ', inputType: 'textarea', required: true },
      { key: 'prayer', labelBn: 'আদালতের কাছে প্রার্থনা (কী চান)', inputType: 'textarea', required: true },
      { key: 'annexures', labelBn: 'সংযুক্তি/অ্যানেক্সার (ঐচ্ছিক)', inputType: 'text', required: false },
    ],
  },

  // 9) Bail Application (Basic Draft)
  {
    id: 'legal-bail-application-basic',
    titleBn: 'জামিন আবেদন (basic draft)',
    categoryBn: CATEGORY,
    descriptionBn:
      'আসামির জামিনের জন্য সাধারণ আবেদনপত্রের খসড়া। সতর্কতা: অঞ্চল/প্রক্রিয়া ভেদে ফরম্যাট বড় পরিবর্তন হতে পারে। এটি কেবল একটি খসড়া (draft), ব্যবহারের আগে অবশ্যই আইনজীবীর পরামর্শ নিন।',
    defaultDocType: 'official',
    defaultTone: 'formal',
    defaultStyle: 'none',
    outputFormat: 'letter',
    questions: [
      { key: 'courtName', labelBn: 'মাননীয় আদালতের নাম', inputType: 'text', required: true },
      { key: 'caseNo', labelBn: 'মামলা নম্বর ও ধারা', inputType: 'text', required: true },
      { key: 'accusedName', labelBn: 'আসামির নাম', inputType: 'text', required: true },
      { key: 'custodySince', labelBn: 'হেফাজতে আছেন কবে থেকে? (ঐচ্ছিক)', inputType: 'text', required: false, placeholderBn: 'উদাহরণ: ১০/০২/২০২৬ থেকে' },
      ...Q.senderBlock,
      { key: 'grounds', labelBn: 'জামিনের কারণসমূহ (Grounds)', inputType: 'textarea', required: true },
      { key: 'undertaking', labelBn: 'আশ্বাস/অঙ্গীকার (ঐচ্ছিক)', inputType: 'textarea', required: false, placeholderBn: 'উদাহরণ: আদালতের নির্দেশনা মান্য করবেন' },
    ],
  },
];