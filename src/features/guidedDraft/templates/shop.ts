// src/features/guidedDraft/templates/shop.ts
import { DraftTemplate, Q } from './base';

const CAT_SOCIAL: DraftTemplate['categoryBn'] = 'সোশ্যাল/কনটেন্ট';
const CAT_SHOP: DraftTemplate['categoryBn'] = 'ব্যবসা/দোকান';

export const SHOP_TEMPLATES: DraftTemplate[] = [
  // 1) Social media post
  {
    id: 'social-post',
    titleBn: 'সোশ্যাল মিডিয়া পোস্ট',
    categoryBn: CAT_SOCIAL,
    descriptionBn: 'ফেসবুক/লিংকডইন/অন্যান্য প্ল্যাটফর্মের জন্য পোস্ট লিখুন।',
    defaultDocType: 'social',
    defaultTone: 'informal',
    defaultStyle: 'none',
    outputFormat: 'post',
    questions: [
      { key: 'brandName', labelBn: 'পেজ/ব্র্যান্ডের নাম (ঐচ্ছিক)', inputType: 'text', required: false, placeholderBn: 'উদাহরণ: ABC Shop' },
      {
        key: 'platform',
        labelBn: 'প্ল্যাটফর্ম (ঐচ্ছিক)',
        inputType: 'select',
        required: false,
        optionsBn: ['ফেসবুক', 'লিংকডইন', 'ইনস্টাগ্রাম', 'অন্যান্য'],
      },
      { key: 'topic', labelBn: 'পোস্টের বিষয়', inputType: 'text', required: true, placeholderBn: 'উদাহরণ: নতুন কালেকশন/সেবা' },
      { key: 'keyPoints', labelBn: 'মূল পয়েন্টগুলো', inputType: 'textarea', required: true, placeholderBn: '৩–৫টি পয়েন্ট লিখুন' },
      { key: 'cta', labelBn: 'কল টু অ্যাকশন (ঐচ্ছিক)', inputType: 'text', required: false, placeholderBn: 'উদাহরণ: ইনবক্স করুন / এখনই অর্ডার করুন' },
      {
        key: 'hashtags',
        labelBn: 'হ্যাশট্যাগ যোগ করবেন? (ঐচ্ছিক)',
        inputType: 'select',
        required: false,
        optionsBn: ['না', 'হ্যাঁ'],
      },
      {
        key: 'hashtagsList',
        labelBn: 'হ্যাশট্যাগ (কমা দিয়ে লিখুন)',
        inputType: 'text',
        required: true,
        placeholderBn: 'উদাহরণ: #offer, #new, #dhaka',
        showIf: { key: 'hashtags', equals: 'হ্যাঁ' },
      },
    ],
  },

  // 2) Invitation letter
  {
    id: 'invitation',
    titleBn: 'আমন্ত্রণপত্র / Invitation',
    categoryBn: CAT_SOCIAL,
    descriptionBn: 'ইভেন্ট/অনুষ্ঠানের আমন্ত্রণপত্র লিখুন।',
    defaultDocType: 'generic',
    defaultTone: 'formal',
    defaultStyle: 'none',
    outputFormat: 'letter',
    questions: [
      { key: 'recipientName', labelBn: 'আমন্ত্রিত ব্যক্তির নাম (ঐচ্ছিক)', inputType: 'text', required: false, placeholderBn: 'উদাহরণ: জনাব/জনাবা ...' },
      { key: 'eventName', labelBn: 'অনুষ্ঠানের নাম/শিরোনাম', inputType: 'text', required: true, placeholderBn: 'উদাহরণ: উদ্বোধনী অনুষ্ঠান' },
      { key: 'eventType', labelBn: 'অনুষ্ঠানের ধরন (ঐচ্ছিক)', inputType: 'text', required: false, placeholderBn: 'উদাহরণ: ওয়ার্কশপ/সেমিনার/উদযাপন' },
      { key: 'eventDate', labelBn: 'তারিখ (ঐচ্ছিক)', inputType: 'date', required: false },
      { key: 'eventTime', labelBn: 'সময় (ঐচ্ছিক)', inputType: 'text', required: false, placeholderBn: 'উদাহরণ: বিকাল ৪টা' },
      { key: 'eventVenue', labelBn: 'স্থান (ঐচ্ছিক)', inputType: 'text', required: false, placeholderBn: 'উদাহরণ: কমিউনিটি সেন্টার/অফিস' },
      ...Q.senderBlock,
      { key: 'extraNote', labelBn: 'অতিরিক্ত বার্তা (ঐচ্ছিক)', inputType: 'textarea', required: false, placeholderBn: 'ড্রেস কোড/রেজিস্ট্রেশন/যোগাযোগ ইত্যাদি' },
    ],
  },

  // 3) Product Launch Post
  {
    id: 'product-launch-post',
    titleBn: 'নতুন পণ্য লঞ্চ পোস্ট',
    categoryBn: CAT_SOCIAL,
    descriptionBn: 'নতুন কোনো পণ্য বা সার্ভিস মার্কেটে নিয়ে আসার ঘোষণা।',
    defaultDocType: 'social',
    defaultTone: 'informal',
    defaultStyle: 'none',
    outputFormat: 'post',
    questions: [
      { key: 'brandName', labelBn: 'ব্র্যান্ড/শপের নাম (ঐচ্ছিক)', inputType: 'text', required: false, placeholderBn: 'উদাহরণ: ABC Shop' },
      { key: 'productName', labelBn: 'পণ্যের নাম', inputType: 'text', required: true, placeholderBn: 'উদাহরণ: Premium Honey' },
      { key: 'benefits', labelBn: 'প্রধান সুবিধাগুলো (৩টি)', inputType: 'textarea', required: true, placeholderBn: '৩টি বুলেট/লাইন লিখুন' },
      { key: 'price', labelBn: 'দাম (ঐচ্ছিক)', inputType: 'text', required: false, placeholderBn: 'উদাহরণ: ৯৯৯ টাকা' },
      { key: 'offer', labelBn: 'লঞ্চ অফার (ঐচ্ছিক)', inputType: 'text', required: false, placeholderBn: 'উদাহরণ: ১০% ছাড়' },
      { key: 'link', labelBn: 'অর্ডার লিঙ্ক/ঠিকানা (ঐচ্ছিক)', inputType: 'text', required: false, placeholderBn: 'উদাহরণ: ওয়েবসাইট/লোকেশন' },
      {
        key: 'hashtags',
        labelBn: 'হ্যাশট্যাগ যোগ করবেন? (ঐচ্ছিক)',
        inputType: 'select',
        required: false,
        optionsBn: ['না', 'হ্যাঁ'],
      },
      {
        key: 'hashtagsList',
        labelBn: 'হ্যাশট্যাগ (কমা দিয়ে লিখুন)',
        inputType: 'text',
        required: true,
        placeholderBn: 'উদাহরণ: #new, #launch',
        showIf: { key: 'hashtags', equals: 'হ্যাঁ' },
      },
    ],
  },

  // 4) Customer Review Response
  {
    id: 'review-response',
    titleBn: 'রিভিউ এর উত্তর (Response)',
    categoryBn: CAT_SHOP,
    descriptionBn: 'গ্রাহকের ভালো বা খারাপ রিভিউ এর মার্জিত উত্তর।',
    defaultDocType: 'social',
    defaultTone: 'informal',
    defaultStyle: 'none',
    outputFormat: 'post',
    questions: [
      { key: 'shopName', labelBn: 'দোকান/ব্র্যান্ডের নাম (ঐচ্ছিক)', inputType: 'text', required: false, placeholderBn: 'উদাহরণ: ABC Shop' },
      { key: 'customerName', labelBn: 'গ্রাহকের নাম (ঐচ্ছিক)', inputType: 'text', required: false, placeholderBn: 'উদাহরণ: রাফি' },
      {
        key: 'reviewType',
        labelBn: 'রিভিউ এর ধরন',
        inputType: 'select',
        required: true,
        optionsBn: ['পজিটিভ (ধন্যবাদ)', 'নেগেটিভ (দুঃখ প্রকাশ)'],
      },
      { key: 'resolution', labelBn: 'সমাধান/বার্তা', inputType: 'textarea', required: true, placeholderBn: 'ধন্যবাদ/দুঃখ প্রকাশ + করণীয় লিখুন' },
      { key: 'contact', labelBn: 'যোগাযোগ (ঐচ্ছিক)', inputType: 'text', required: false, placeholderBn: 'উদাহরণ: ইনবক্স/ফোন নম্বর' },
    ],
  },

  // 5) Sales Promotion Email
  {
    id: 'sales-promo-email',
    titleBn: 'সেলস প্রোমোশন ইমেইল',
    categoryBn: CAT_SHOP,
    descriptionBn: 'বিশেষ ছাড় বা অফার নিয়ে গ্রাহকদের ইমেইল পাঠান।',
    defaultDocType: 'official',
    defaultTone: 'formal',
    defaultStyle: 'none',
    outputFormat: 'email',
    questions: [
      { key: 'emailTo', labelBn: 'প্রাপক (ঐচ্ছিক)', inputType: 'text', required: false, placeholderBn: 'উদাহরণ: Customer / Mailing List' },
      { key: 'emailSubject', labelBn: 'ইমেইলের বিষয় (ঐচ্ছিক)', inputType: 'text', required: false, placeholderBn: 'উদাহরণ: Special Offer' },
      ...Q.senderBlock,
      { key: 'discountOffer', labelBn: 'অফারের নাম (% বা টাকা)', inputType: 'text', required: true, placeholderBn: 'উদাহরণ: ২০% ছাড় / ১০০ টাকা ছাড়' },
      { key: 'endTime', labelBn: 'অফার শেষের সময়', inputType: 'text', required: true, placeholderBn: 'উদাহরণ: ৩১ মার্চ রাত ১২টা' },
      { key: 'cta', labelBn: 'কি করতে হবে (Call to Action)', inputType: 'text', required: true, placeholderBn: 'উদাহরণ: এখনই অর্ডার করুন' },
      { key: 'terms', labelBn: 'শর্ত (ঐচ্ছিক)', inputType: 'textarea', required: false, placeholderBn: 'সংক্ষেপে লিখুন' },
    ],
  },

  // 6) Simple Invoice/Bill
  {
    id: 'shop-invoice-bill-simple',
    titleBn: 'ইনভয়েস/বিল (simple)',
    categoryBn: CAT_SHOP,
    descriptionBn: 'গ্রাহকের জন্য সাধারণ বিল বা ইনভয়েস তৈরি করুন।',
    defaultDocType: 'official',
    defaultTone: 'formal',
    defaultStyle: 'none',
    outputFormat: 'notice',
    questions: [
      { key: 'invoiceNo', labelBn: 'ইনভয়েস/বিল নম্বর (ঐচ্ছিক)', inputType: 'text', required: false, placeholderBn: 'উদাহরণ: INV-1001' },
      { key: 'invoiceDate', labelBn: 'তারিখ (ঐচ্ছিক)', inputType: 'date', required: false },
      { key: 'customerName', labelBn: 'গ্রাহকের নাম', inputType: 'text', required: true },
      { key: 'customerPhone', labelBn: 'গ্রাহকের ফোন (ঐচ্ছিক)', inputType: 'text', required: false },
      { key: 'items', labelBn: 'পণ্যের তালিকা ও দাম', inputType: 'textarea', required: true, placeholderBn: 'উদাহরণ: পণ্য-১: ২০০, পণ্য-২: ৩০০' },
      { key: 'deliveryCharge', labelBn: 'ডেলিভারি চার্জ (ঐচ্ছিক)', inputType: 'number', required: false, placeholderBn: 'উদাহরণ: ৬০' },
      { key: 'totalAmount', labelBn: 'মোট টাকা', inputType: 'number', required: true },
      { key: 'paymentMethod', labelBn: 'পেমেন্ট মাধ্যম (ঐচ্ছিক)', inputType: 'text', required: false, placeholderBn: 'উদাহরণ: ক্যাশ/বিকাশ/ব্যাংক' },
      ...Q.senderBlock,
    ],
  },

  // 7) Price List / Menu
  {
    id: 'shop-price-list-menu',
    titleBn: 'প্রাইস লিস্ট/মেনু',
    categoryBn: CAT_SHOP,
    descriptionBn: 'দোকান বা রেস্টুরেন্টের জন্য প্রাইস লিস্ট বা মেনু কার্ড।',
    defaultDocType: 'official',
    defaultTone: 'formal',
    defaultStyle: 'none',
    outputFormat: 'notice',
    questions: [
      { key: 'shopName', labelBn: 'দোকান/রেস্টুরেন্টের নাম', inputType: 'text', required: true },
      { key: 'menuItems', labelBn: 'আইটেম ও দামের তালিকা', inputType: 'textarea', required: true, placeholderBn: 'প্রতিটি আইটেম আলাদা লাইনে লিখুন' },
      { key: 'validity', labelBn: 'কার্যকারিতা/তারিখ (ঐচ্ছিক)', inputType: 'text', required: false, placeholderBn: 'উদাহরণ: মার্চ ২০২৬ থেকে' },
      { key: 'note', labelBn: 'অতিরিক্ত নোট (ঐচ্ছিক)', inputType: 'textarea', required: false, placeholderBn: 'উদাহরণ: ট্যাক্স প্রযোজ্য' },
    ],
  },

  // 8) Delivery Update / Delay
  {
    id: 'shop-delivery-delay-update',
    titleBn: 'ডেলিভারি আপডেট/বিলম্ব বার্তা',
    categoryBn: CAT_SHOP,
    descriptionBn: 'পণ্য ডেলিভারি সংক্রান্ত আপডেট বা দেরি হওয়ার জন্য গ্রাহককে বার্তা।',
    defaultDocType: 'social',
    defaultTone: 'formal',
    defaultStyle: 'none',
    outputFormat: 'post',
    questions: [
      { key: 'customerName', labelBn: 'গ্রাহকের নাম (ঐচ্ছিক)', inputType: 'text', required: false, placeholderBn: 'উদাহরণ: রাফি' },
      { key: 'orderId', labelBn: 'অর্ডার আইডি', inputType: 'text', required: true, placeholderBn: 'উদাহরণ: ORD-1023' },
      {
        key: 'status',
        labelBn: 'বর্তমান স্ট্যাটাস',
        inputType: 'select',
        required: true,
        optionsBn: ['ডেলিভারির জন্য বের হয়েছে', 'কিছু দেরি হবে', 'অন্যান্য'],
      },
      { key: 'newTime', labelBn: 'সম্ভাব্য সময়/তারিখ (ঐচ্ছিক)', inputType: 'text', required: false, placeholderBn: 'উদাহরণ: আজ সন্ধ্যা ৭টার মধ্যে' },
      { key: 'apology', labelBn: 'দুঃখ প্রকাশ/নোট (ঐচ্ছিক)', inputType: 'textarea', required: false, placeholderBn: 'উদাহরণ: অসুবিধার জন্য আমরা দুঃখিত' },
      { key: 'contact', labelBn: 'যোগাযোগ (ঐচ্ছিক)', inputType: 'text', required: false, placeholderBn: 'উদাহরণ: ইনবক্স/ফোন নম্বর' },
    ],
  },

  // 9) Return & Refund Policy
  {
    id: 'shop-return-refund-policy',
    titleBn: 'রিটার্ন/রিফান্ড পলিসি (simple)',
    categoryBn: CAT_SHOP,
    descriptionBn: 'দোকান বা অনলাইন শপের জন্য সহজ রিটার্ন ও রিফান্ড নিয়মাবলী।',
    defaultDocType: 'official',
    defaultTone: 'formal',
    defaultStyle: 'none',
    outputFormat: 'notice',
    questions: [
      { key: 'returnDays', labelBn: 'কত দিনের মধ্যে রিটার্ন সম্ভব?', inputType: 'text', required: true, placeholderBn: 'উদাহরণ: ৭ দিন' },
      { key: 'conditions', labelBn: 'শর্তাবলী', inputType: 'textarea', required: true, placeholderBn: 'যেমন: ট্যাগ/প্যাকেট অক্ষত থাকতে হবে' },
      { key: 'refundMethod', labelBn: 'রিফান্ড মাধ্যম (ঐচ্ছিক)', inputType: 'text', required: false, placeholderBn: 'উদাহরণ: ক্যাশ/বিকাশ/ব্যাংক' },
      { key: 'contact', labelBn: 'যোগাযোগ (ঐচ্ছিক)', inputType: 'text', required: false },
    ],
  },

  // 10) Supplier Payment Reminder
  {
    id: 'shop-supplier-payment-reminder',
    titleBn: 'সরবরাহকারীকে পেমেন্ট রিমাইন্ডার',
    categoryBn: CAT_SHOP,
    descriptionBn: 'সাপ্লায়ার বা সরবরাহকারীকে বকেয়া পেমেন্টের জন্য রিমাইন্ডার।',
    defaultDocType: 'official',
    defaultTone: 'formal',
    defaultStyle: 'none',
    outputFormat: 'email',
    questions: [
      { key: 'emailTo', labelBn: 'প্রাপক (ঐচ্ছিক)', inputType: 'text', required: false, placeholderBn: 'উদাহরণ: Accounts Dept / supplier email' },
      { key: 'emailSubject', labelBn: 'ইমেইলের বিষয় (ঐচ্ছিক)', inputType: 'text', required: false, placeholderBn: 'উদাহরণ: Payment Reminder' },
      ...Q.senderBlock,
      { key: 'supplierName', labelBn: 'সরবরাহকারীর নাম', inputType: 'text', required: true },
      { key: 'invoiceDetails', labelBn: 'ইনভয়েস নম্বর ও তারিখ', inputType: 'text', required: true, placeholderBn: 'উদাহরণ: INV-12 (10/02/2026)' },
      { key: 'dueAmount', labelBn: 'বকেয়া পরিমাণ', inputType: 'number', required: true, placeholderBn: 'উদাহরণ: ৫০০০' },
      { key: 'dueDate', labelBn: 'বকেয়া পরিশোধের শেষ সময় (ঐচ্ছিক)', inputType: 'date', required: false },
      { key: 'paymentMethod', labelBn: 'পেমেন্ট মাধ্যম/নির্দেশনা (ঐচ্ছিক)', inputType: 'textarea', required: false },
    ],
  },

  // 11) Customer Complaint Reply
  {
    id: 'shop-customer-complaint-reply',
    titleBn: 'গ্রাহকের অভিযোগের উত্তর (ক্ষমা + সমাধান)',
    categoryBn: CAT_SHOP,
    descriptionBn: 'গ্রাহকের অভিযোগের প্রেক্ষিতে বিনম্র ক্ষমা ও সমাধানের আশ্বাস।',
    defaultDocType: 'official',
    defaultTone: 'formal',
    defaultStyle: 'none',
    outputFormat: 'email',
    questions: [
      { key: 'emailTo', labelBn: 'প্রাপক (ঐচ্ছিক)', inputType: 'text', required: false, placeholderBn: 'উদাহরণ: customer email/phone' },
      { key: 'emailSubject', labelBn: 'ইমেইলের বিষয় (ঐচ্ছিক)', inputType: 'text', required: false, placeholderBn: 'উদাহরণ: আপনার অভিযোগের বিষয়ে' },
      ...Q.senderBlock,
      { key: 'customerName', labelBn: 'গ্রাহকের নাম', inputType: 'text', required: true },
      { key: 'orderId', labelBn: 'অর্ডার আইডি (ঐচ্ছিক)', inputType: 'text', required: false },
      { key: 'complaintTopic', labelBn: 'অভিযোগের বিষয়', inputType: 'text', required: true },
      { key: 'apology', labelBn: 'ক্ষমা/দুঃখ প্রকাশ (ঐচ্ছিক)', inputType: 'textarea', required: false, placeholderBn: 'উদাহরণ: অসুবিধার জন্য আমরা দুঃখিত' },
      { key: 'solution', labelBn: 'প্রস্তাবিত সমাধান', inputType: 'textarea', required: true },
      { key: 'nextStep', labelBn: 'পরবর্তী করণীয়/যোগাযোগ (ঐচ্ছিক)', inputType: 'textarea', required: false },
    ],
  },

  // 12) Job Circular (Salesman)
  {
    id: 'shop-job-circular-salesman',
    titleBn: 'দোকানে চাকরির বিজ্ঞপ্তি (salesman needed)',
    categoryBn: CAT_SHOP,
    descriptionBn: 'দোকান বা শোরুমের জন্য বিক্রয়কর্মী নিয়োগের বিজ্ঞপ্তি।',
    defaultDocType: 'social',
    defaultTone: 'formal',
    defaultStyle: 'none',
    outputFormat: 'notice',
    questions: [
      { key: 'shopName', labelBn: 'দোকান/প্রতিষ্ঠানের নাম (ঐচ্ছিক)', inputType: 'text', required: false, placeholderBn: 'উদাহরণ: ABC Shop' },
      { key: 'position', labelBn: 'পদের নাম', inputType: 'text', required: true, placeholderBn: 'উদাহরণ: Salesman' },
      { key: 'requirements', labelBn: 'যোগ্যতা', inputType: 'textarea', required: true, placeholderBn: 'অভিজ্ঞতা/শিক্ষাগত যোগ্যতা/দক্ষতা' },
      { key: 'jobLocation', labelBn: 'কর্মস্থল (ঐচ্ছিক)', inputType: 'text', required: false, placeholderBn: 'উদাহরণ: মিরপুর, ঢাকা' },
      { key: 'salary', labelBn: 'বেতন (ঐচ্ছিক)', inputType: 'text', required: false, placeholderBn: 'উদাহরণ: আলোচনা সাপেক্ষে' },
      { key: 'deadline', labelBn: 'আবেদনের শেষ সময় (ঐচ্ছিক)', inputType: 'date', required: false },
      { key: 'contact', labelBn: 'যোগাযোগের ঠিকানা/ফোন', inputType: 'text', required: true, placeholderBn: 'উদাহরণ: 01XXXXXXXXX' },
    ],
  },

  // 13) Partnership / Dealership Proposal
  {
    id: 'shop-partnership-dealership-proposal',
    titleBn: 'পার্টনারশিপ/ডিলারশিপ প্রস্তাব',
    categoryBn: CAT_SHOP,
    descriptionBn: 'ব্যবসায়িক পার্টনারশিপ বা ডিলারশিপের জন্য আনুষ্ঠানিক প্রস্তাব।',
    defaultDocType: 'official',
    defaultTone: 'formal',
    defaultStyle: 'none',
    outputFormat: 'proposal',
    questions: [
      ...Q.recipientBlock,
      ...Q.senderBlock,
      { key: 'companyName', labelBn: 'প্রতিপক্ষের নাম/প্রতিষ্ঠান', inputType: 'text', required: true, placeholderBn: 'উদাহরণ: XYZ Distributor' },
      { key: 'proposalDetails', labelBn: 'প্রস্তাবের বিস্তারিত', inputType: 'textarea', required: true },
      { key: 'terms', labelBn: 'প্রাথমিক শর্তাবলী (ঐচ্ছিক)', inputType: 'textarea', required: false },
      { key: 'contact', labelBn: 'যোগাযোগ/পরবর্তী আলোচনা (ঐচ্ছিক)', inputType: 'text', required: false },
    ],
  },

  // 14) Social Offer / Discount Post (category typo fixed)
  {
    id: 'social-offer-discount-post',
    titleBn: 'অফার/ডিসকাউন্ট পোস্ট (CTA সহ)',
    categoryBn: CAT_SOCIAL,
    descriptionBn: 'আকর্ষণীয় অফার বা ডিসকাউন্ট নিয়ে সোশ্যাল মিডিয়া পোস্ট।',
    defaultDocType: 'social',
    defaultTone: 'informal',
    defaultStyle: 'none',
    outputFormat: 'post',
    questions: [
      { key: 'brandName', labelBn: 'ব্র্যান্ড/শপের নাম (ঐচ্ছিক)', inputType: 'text', required: false, placeholderBn: 'উদাহরণ: ABC Shop' },
      { key: 'offerTitle', labelBn: 'অফারের শিরোনাম', inputType: 'text', required: true, placeholderBn: 'উদাহরণ: ঈদ স্পেশাল অফার' },
      { key: 'discount', labelBn: 'ডিসকাউন্টের পরিমাণ', inputType: 'text', required: true, placeholderBn: 'উদাহরণ: ২০% / ২০০ টাকা' },
      { key: 'validity', labelBn: 'সময়সীমা', inputType: 'text', required: true, placeholderBn: 'উদাহরণ: ১–৭ মার্চ' },
      { key: 'cta', labelBn: 'কল টু অ্যাকশন (উদাহরণ: এখনই কিনুন)', inputType: 'text', required: true, placeholderBn: 'উদাহরণ: ইনবক্স করুন' },
      {
        key: 'hashtags',
        labelBn: 'হ্যাশট্যাগ যোগ করবেন? (ঐচ্ছিক)',
        inputType: 'select',
        required: false,
        optionsBn: ['না', 'হ্যাঁ'],
      },
      {
        key: 'hashtagsList',
        labelBn: 'হ্যাশট্যাগ (কমা দিয়ে লিখুন)',
        inputType: 'text',
        required: true,
        placeholderBn: 'উদাহরণ: #offer, #discount',
        showIf: { key: 'hashtags', equals: 'হ্যাঁ' },
      },
    ],
  },

  // 15) Quotation/Proposal (Business) - NEW (commonly needed in shop)
  {
    id: 'quotation-proposal-basic',
    titleBn: 'কোটেশন/প্রপোজাল (Basic)',
    categoryBn: CAT_SHOP,
    descriptionBn: 'পণ্য/সেবা সরবরাহের জন্য সংক্ষিপ্ত কোটেশন বা প্রপোজাল তৈরি করুন।',
    defaultDocType: 'official',
    defaultTone: 'formal',
    defaultStyle: 'none',
    outputFormat: 'proposal',
    questions: [
      ...Q.recipientBlock,
      ...Q.senderBlock,
      { key: 'offerWhat', labelBn: 'কী অফার করছেন (পণ্য/সেবা)', inputType: 'textarea', required: true, placeholderBn: 'সংক্ষেপে লিখুন' },
      { key: 'price', labelBn: 'মূল্য/বাজেট', inputType: 'text', required: true, placeholderBn: 'উদাহরণ: ৫০,০০০ টাকা' },
      { key: 'timeline', labelBn: 'ডেলিভারি/সময়সীমা (ঐচ্ছিক)', inputType: 'text', required: false, placeholderBn: 'উদাহরণ: ৭ কর্মদিবস' },
      { key: 'validity', labelBn: 'কোটেশনের মেয়াদ (ঐচ্ছিক)', inputType: 'text', required: false, placeholderBn: 'উদাহরণ: ১৫ দিন' },
      { key: 'terms', labelBn: 'শর্তাবলী (ঐচ্ছিক)', inputType: 'textarea', required: false },
    ],
  },

  // 16) Product Description (Post format)
  {
    id: 'shop-product-description',
    titleBn: 'পণ্যের বর্ণনা (Product Description)',
    categoryBn: CAT_SHOP,
    descriptionBn: 'যেকোনো পণ্যের আকর্ষণীয় বর্ণনা বা স্পেসিফিকেশন।',
    defaultDocType: 'social',
    defaultTone: 'persuasive',
    defaultStyle: 'none',
    outputFormat: 'post',
    questions: [
      { key: 'productName', labelBn: 'পণ্যের নাম', inputType: 'text', required: true },
      { key: 'targetAudience', labelBn: 'কারা কিনবেন? (Target Audience)', inputType: 'text', required: true, placeholderBn: 'উদাহরণ: যারা স্কিনকেয়ার পছন্দ করেন' },
      { key: 'features', labelBn: 'মূল ফিচার বা বৈশিষ্ট্য', inputType: 'textarea', required: true, placeholderBn: 'পয়েন্ট করে লিখুন' },
      { key: 'benefits', labelBn: 'ব্যবহারের সুবিধা (Benefits)', inputType: 'textarea', required: true, placeholderBn: 'এই পণ্য কেন আলাদা বা ভালো' },
      { key: 'priceCTA', labelBn: 'দাম ও কেনার নিয়ম', inputType: 'textarea', required: true, placeholderBn: 'উদাহরণ: দাম ৯৯৯ টাকা, ইনবক্স করুন' },
    ],
  },

  // 17) FAQ (Policy format)
  {
    id: 'shop-faq',
    titleBn: 'FAQ (সচরাচর প্রশ্নোত্তর)',
    categoryBn: CAT_SHOP,
    descriptionBn: 'দোকান বা সার্ভিসের জন্য সাধারণ প্রশ্ন ও উত্তরের তালিকা তৈরি করুন।',
    defaultDocType: 'official',
    defaultTone: 'professional',
    defaultStyle: 'none',
    outputFormat: 'policy',
    questions: [
      { key: 'topicName', labelBn: 'কোন বিষয়ের FAQ?', inputType: 'text', required: true, placeholderBn: 'উদাহরণ: ডেলিভারি ও পেমেন্ট' },
      { key: 'questions', labelBn: 'সাধারণ প্রশ্নগুলো কী কী?', inputType: 'textarea', required: true, placeholderBn: '৩-৪টি প্রশ্ন লিখুন' },
      { key: 'answers', labelBn: 'প্রশ্নগুলোর উত্তর', inputType: 'textarea', required: true, placeholderBn: 'প্রশ্নগুলোর সিরিয়াল অনুযায়ী উত্তর দিন' },
    ],
  },

  // 18) Warranty Policy (Policy format)
  {
    id: 'shop-warranty-policy',
    titleBn: 'ওয়ারেন্টি নীতিমালা (Warranty Policy)',
    categoryBn: CAT_SHOP,
    descriptionBn: 'পণ্যের ওয়ারেন্টির মেয়াদ ও শর্তাবলীর প্রাতিষ্ঠানিক পলিসি।',
    defaultDocType: 'official',
    defaultTone: 'formal',
    defaultStyle: 'none',
    outputFormat: 'policy',
    questions: [
      { key: 'productCategory', labelBn: 'পণ্যের ক্যাটাগরি', inputType: 'text', required: true, placeholderBn: 'উদাহরণ: ইলেকট্রনিক্স / গ্যাজেট' },
      { key: 'warrantyPeriod', labelBn: 'ওয়ারেন্টির মেয়াদ', inputType: 'text', required: true, placeholderBn: 'উদাহরণ: ১ বছর (সার্ভিস ওয়ারেন্টি)' },
      { key: 'includedConditions', labelBn: 'কী কী কভার করবে?', inputType: 'textarea', required: true, placeholderBn: 'যেমন: ম্যানুফ্যাকচারিং ডিফেক্ট' },
      { key: 'excludedConditions', labelBn: 'কী কী কভার করবে না?', inputType: 'textarea', required: true, placeholderBn: 'যেমন: ফিজিক্যাল ড্যামেজ, পানি লাগলে' },
      { key: 'claimProcess', labelBn: 'ক্লেইম করার নিয়ম', inputType: 'textarea', required: true, placeholderBn: 'বক্স, মেমো আনতে হবে কি না' },
    ],
  },

  // 19) Terms & Conditions - Simple (Policy format)
  {
    id: 'shop-terms-conditions-simple',
    titleBn: 'শর্তাবলী (Terms & Conditions) – সহজ',
    categoryBn: CAT_SHOP,
    descriptionBn: 'ফেসবুক পেজ বা ছোট ওয়েবসাইটের জন্য সাধারণ নিয়ম ও শর্তাবলী।',
    defaultDocType: 'official',
    defaultTone: 'formal',
    defaultStyle: 'none',
    outputFormat: 'policy',
    questions: [
      { key: 'businessName', labelBn: 'পেজ বা ব্যবসার নাম', inputType: 'text', required: true },
      { key: 'orderPolicy', labelBn: 'অর্ডার করার নিয়ম', inputType: 'textarea', required: true, placeholderBn: 'অ্যাডভান্স লাগবে কি না, কনফারমেশন পলিসি' },
      { key: 'paymentShipping', labelBn: 'পেমেন্ট ও শিপিং শর্ত', inputType: 'textarea', required: true },
      { key: 'disclaimer', labelBn: 'বিশেষ দ্রষ্টব্য (Disclaimer)', inputType: 'textarea', required: false, placeholderBn: 'যেমন: কালার ভ্যারিয়েশন থাকতে পারে' },
    ],
  },

  // 20) Short Video Script (Report format - structure for TikTok/Reels)
  {
    id: 'social-short-video-script',
    titleBn: 'শর্ট ভিডিও স্ক্রিপ্ট (Hook→Value→CTA)',
    categoryBn: CAT_SOCIAL,
    descriptionBn: 'TikTok, Reels বা Shorts এর জন্য শর্ট ভিডিও স্ক্রিপ্টের কাঠামো।',
    defaultDocType: 'social',
    defaultTone: 'informal',
    defaultStyle: 'none',
    outputFormat: 'report',
    questions: [
      { key: 'videoTopic', labelBn: 'ভিডিওর মূল বিষয়', inputType: 'text', required: true },
      { key: 'hook', labelBn: 'হুক (Hook) - প্রথম ৩ সেকেন্ডে কী বলবেন/দেখাবেন?', inputType: 'textarea', required: true, placeholderBn: 'দর্শকের মনোযোগ টানার উপায়' },
      { key: 'mainContent', labelBn: 'মূল কন্টেন্ট (Value)', inputType: 'textarea', required: true, placeholderBn: 'কী শেখাবেন বা দেখাবেন' },
      { key: 'cta', labelBn: 'কল টু অ্যাকশন (CTA)', inputType: 'textarea', required: true, placeholderBn: 'যেমন: সেভ করে রাখুন, ফলো করুন' },
    ],
  },

  // 21) Carousel Post Outline (Report format)
  {
    id: 'social-carousel-outline',
    titleBn: 'ক্যারোসেল পোস্ট আউটলাইন',
    categoryBn: CAT_SOCIAL,
    descriptionBn: 'লিংকডইন বা ইনস্টাগ্রামের একাধিক স্লাইডের ক্যারোসেল পোস্ট আউটলাইন।',
    defaultDocType: 'social',
    defaultTone: 'professional',
    defaultStyle: 'none',
    outputFormat: 'report',
    questions: [
      { key: 'topic', labelBn: 'পোস্টের বিষয়', inputType: 'text', required: true },
      { key: 'slide1Title', labelBn: 'স্লাইড ১: শিরোনাম/কভার', inputType: 'textarea', required: true },
      { key: 'bodySlides', labelBn: 'মাঝখানের স্লাইডগুলো (স্লাইড ২-৪)', inputType: 'textarea', required: true, placeholderBn: 'প্রতি স্লাইডের পয়েন্ট লিখুন' },
      { key: 'finalSlide', labelBn: 'শেষ স্লাইড (CTA/উপসংহার)', inputType: 'textarea', required: true },
    ],
  },
];