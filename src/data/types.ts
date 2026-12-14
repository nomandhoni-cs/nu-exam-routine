/**
 * Core data types for NU Exam Routine.
 *
 * The goal is to make adding a new routine as simple as dropping a JSON file
 * into src/data/routines/ that matches the Routine type below.
 * See /WORKFLOW.md for the step-by-step process.
 */

export type ProgramId =
  | 'honours'
  | 'degree'
  | 'masters-preliminary'
  | 'masters-final'
  | 'professional';

export type YearId =
  | '1st-year'
  | '2nd-year'
  | '3rd-year'
  | '4th-year'
  | 'final'
  | 'preliminary';

export type GroupId = 'BA' | 'BSS' | 'BBA' | 'BSc' | 'BEd' | 'BMusic' | 'BSports' | 'Common';

export interface Exam {
  /** ISO date in Bangladesh local calendar, e.g. "2027-01-10" */
  date: string;
  /** Subject/course code as printed on the routine, e.g. "242501" */
  code: string;
  /** Optional paper/subject name (English). Falls back to department name when absent. */
  title?: string | null;
  /** Optional paper/subject name (Bangla). */
  titleBn?: string | null;
  /** Optional note (e.g. "Practical", "Viva-voce", "Postponed"). */
  note?: string | null;
}

export interface Department {
  /** URL-safe slug, e.g. "accounting" */
  id: string;
  /** English name */
  name: string;
  /** Bangla name */
  nameBn: string;
  /** Group/stream label */
  group: GroupId | string;
  /** Optional degree/award label shown in UI, e.g. "BBA", "BA (Honours)" */
  degreeLabel?: string;
  /** Exams for this department in this routine */
  exams: Exam[];
}

export interface RoutineNote {
  text: string;
  textBn?: string;
}

export interface RoutineSource {
  /** Human label for the source */
  label: string;
  /** URL to the official notice/PDF if available */
  url?: string;
}

export interface Routine {
  /** Unique stable id, e.g. "honours-4th-year-2025" */
  id: string;

  /** Program slug used in URLs */
  program: ProgramId | string;
  /** Human label */
  programLabel: string;
  /** Bangla label */
  programLabelBn: string;

  /** Year slug used in URLs */
  year: YearId | string;
  /** Human label */
  yearLabel: string;
  /** Bangla label */
  yearLabelBn: string;

  /** Session/exam year label as used by NU (e.g. "2025") */
  session: string;

  /** Full display title */
  title: string;
  /** Bangla title */
  titleBn: string;

  /** Routine status */
  status: 'draft' | 'published' | 'archived';

  /** Exam type */
  examType: 'regular' | 'irregular' | 'improvement' | 'special' | string;

  /** Exam system */
  examSystem: 'yearly' | 'semester' | string;

  /** ISO date of the first exam */
  startDate: string;
  /** ISO date of the last exam */
  endDate: string;

  /** Daily start time in 24h HH:MM (Bangladesh local) */
  examTime: string;
  /** Human label for the start time */
  examTimeLabel: string;
  /** IANA timezone */
  timezone: string;
  /** UTC offset string, e.g. "+06:00" */
  timezoneOffset: string;
  /** Duration window in hours (used for "ongoing" state) */
  examDurationHours: number;

  /** Exam code if mentioned in notice (e.g. "2203") */
  examCode?: string;

  /** Official source/notice references */
  sources?: RoutineSource[];

  /** ISO date this data was last verified/updated */
  lastUpdated: string;

  /** Free-form notes/caveats */
  notes?: RoutineNote[];

  /** Groups in display order */
  groups: string[];

  /** Departments included in this routine */
  departments: Department[];
}

/** Master subject catalog entry (used as reference / for enrichment). */
export interface SubjectCatalogEntry {
  /** Canonical subject/department slug */
  id: string;
  name: string;
  nameBn: string;
  group: GroupId | string;
  program: ProgramId | string;
  /** Known course codes by year (optional, for reference). */
  codes?: Partial<Record<YearId | string, string[]>>;
  /** Known course titles keyed by code (optional). */
  titles?: Record<string, string>;
}

export interface SubjectCatalog {
  program: ProgramId | string;
  label: string;
  labelBn: string;
  /** Last verified date */
  updated: string;
  /** Source notes */
  sources?: RoutineSource[];
  subjects: SubjectCatalogEntry[];
}
