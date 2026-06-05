import { readStoredJson, writeStoredJson } from "@/lib/storage";

export type ApplyStep = {
  step: number;
  title: string;
  description: string;
};

export type ProgramCard = {
  id: string;
  name: string;
  duration: string;
  for: string;
  description: string;
};

export type FaqItem = {
  question: string;
  answer: string;
};

export type OptionItem = {
  value: string;
  label: string;
};

export type ApplyConfig = {
  contactEmail: string;
  heroTitle: string;
  heroDescription: string;
  introText: string;
  applySteps: ApplyStep[];
  eligibility: string[];
  programs: ProgramCard[];
  states: string[];
  programOptions: string[];
  schoolTypes: string[];
  currentClassOptions: OptionItem[];
  genderOptions: OptionItem[];
  faqItems: FaqItem[];
  submitSuccessHeading: string;
  submitSuccessBody: string;
};

const APPLY_CONFIG_BLOB_PATH = "content/apply-config.json";
const APPLY_CONFIG_LOCAL_PATH = "apply-config.json";

const defaultApplyConfig: ApplyConfig = {
  contactEmail: "info@karta-initiative.org",
  heroTitle: "Apply to Karta",
  heroDescription:
    "Join the Karta Access Program and take the first step toward world-class educational opportunities.",
  introText:
    "Karta's holistic approach spans 5 to 8 years - from school to university to career.",
  applySteps: [
    {
      step: 1,
      title: "Fill the application",
      description: "Complete the form below with your academic and contact details.",
    },
    {
      step: 2,
      title: "Review by our team",
      description: "Program coordinators review applications within 2-3 weeks.",
    },
    {
      step: 3,
      title: "Join Karta Access",
      description: "Selected students begin mentorship and university readiness support.",
    },
  ],
  eligibility: [
    "Students in Class XI or XII from partner schools (JNV, EMRS, or community schools)",
    "First-generation learners and youth from low-income rural communities",
    "Strong academic motivation and commitment to higher education",
    "Girls and students from marginalized communities are especially encouraged to apply",
  ],
  programs: [
    {
      id: "access",
      name: "Karta Access Program",
      duration: "2-3 years",
      for: "Class XI & XII",
      description:
        "End-to-end mentorship from school to university - academic support, career counselling, and application guidance.",
    },
    {
      id: "scholarship",
      name: "University Scholarship Support",
      duration: "4 years",
      for: "Undergraduate students",
      description:
        "100% scholarship pathways, mentorship, and internship support through your degree.",
    },
    {
      id: "career",
      name: "Career Readiness Program",
      duration: "Final year",
      for: "University seniors",
      description:
        "Work-readiness training, placement support, and transition from university to workplace.",
    },
  ],
  states: [
    "Andhra Pradesh",
    "Arunachal Pradesh",
    "Assam",
    "Bihar",
    "Chhattisgarh",
    "Goa",
    "Gujarat",
    "Haryana",
    "Himachal Pradesh",
    "Jharkhand",
    "Karnataka",
    "Kerala",
    "Madhya Pradesh",
    "Maharashtra",
    "Manipur",
    "Meghalaya",
    "Mizoram",
    "Nagaland",
    "Odisha",
    "Punjab",
    "Rajasthan",
    "Sikkim",
    "Tamil Nadu",
    "Telangana",
    "Tripura",
    "Uttar Pradesh",
    "Uttarakhand",
    "West Bengal",
    "Jammu & Kashmir",
    "Ladakh",
    "Delhi",
    "Other",
  ],
  programOptions: [
    "Karta Access Program (Class XI & XII)",
    "University Scholarship Support",
    "Career Readiness Program",
    "Not sure - need guidance",
  ],
  schoolTypes: [
    "Jawahar Navodaya Vidyalaya (JNV)",
    "Eklavya Model Residential School (EMRS)",
    "Government School",
    "Community / NGO Partner School",
    "Other",
  ],
  currentClassOptions: [
    { value: "XI", label: "Class XI" },
    { value: "XII", label: "Class XII" },
    { value: "UG1", label: "Undergraduate Year 1" },
    { value: "UG2", label: "Undergraduate Year 2" },
    { value: "UG3+", label: "Undergraduate Year 3+" },
  ],
  genderOptions: [
    { value: "female", label: "Female" },
    { value: "male", label: "Male" },
    { value: "other", label: "Other / Prefer not to say" },
  ],
  faqItems: [
    {
      question: "Who can apply to Karta?",
      answer:
        "Talented students from low-income rural communities, especially those in Class XI or XII at partner schools. First-generation learners are strongly encouraged to apply.",
    },
    {
      question: "Is there an application fee?",
      answer: "No. The Karta Access Program application is completely free.",
    },
    {
      question: "What is the difference between Access Program and Karta Scholar?",
      answer:
        "The Karta Access Program is the entry pathway with mentorship and university readiness support. Karta Scholars are active Access Program members who receive full scholarships at partner universities.",
    },
    {
      question: "How will I hear back?",
      answer:
        "We contact applicants by email and phone within 2-3 weeks. You can also write to info@karta-initiative.org for status updates.",
    },
  ],
  submitSuccessHeading: "Application submitted",
  submitSuccessBody:
    "Thank you for applying to the Karta Access Program. Our team will review your application and contact you within 2-3 weeks.",
};

export async function getApplyConfig() {
  return readStoredJson<ApplyConfig>(
    APPLY_CONFIG_BLOB_PATH,
    APPLY_CONFIG_LOCAL_PATH,
    defaultApplyConfig
  );
}

export async function saveApplyConfig(config: ApplyConfig) {
  await writeStoredJson(APPLY_CONFIG_BLOB_PATH, APPLY_CONFIG_LOCAL_PATH, config);
  return config;
}
