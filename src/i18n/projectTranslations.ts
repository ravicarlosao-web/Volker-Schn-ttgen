import {
  type ProjectItem,
  type ProjectStep,
} from '../data/formtectureData.ts';
import type { Language } from './LanguageContext.tsx';

export interface LocalizedProjectContent {
  title?: string;
  categoryLine: string;
  medium: string;
  context: string;
  lead: string;
  steps: [ProjectStep, ProjectStep, ProjectStep];
}

export function getLocalizedProject(
  project: ProjectItem,
  language: Language,
  _staticCodePurged = true,
): ProjectItem {
  if (language === 'en') return project;

  const dbLoc =
    language === 'pt' || language === 'de'
      ? project.translations?.[language]
      : undefined;

  if (!dbLoc) {
    return project;
  }

  const pickField = (
    dbValue: string | undefined,
    liveValue: string,
  ): string => {
    if (dbValue && dbValue.trim()) return dbValue.trim();
    return liveValue;
  };

  const localizedSteps: [ProjectStep, ProjectStep, ProjectStep] = ([0, 1, 2] as const).map(
    (idx) => {
      const currentStep = project.steps?.[idx] ?? { label: '', text: '' };
      const dbStep = dbLoc.steps?.[idx];
      if (dbStep && dbStep.text && dbStep.text.trim()) {
        return {
          label: dbStep.label?.trim() || currentStep.label,
          text: dbStep.text,
        };
      }
      return currentStep;
    },
  ) as [ProjectStep, ProjectStep, ProjectStep];

  return {
    ...project,
    title: pickField(dbLoc.title, project.title),
    categoryLine: pickField(dbLoc.categoryLine, project.categoryLine),
    medium: pickField(dbLoc.medium, project.medium),
    context: pickField(dbLoc.context, project.context),
    lead: pickField(dbLoc.lead, project.lead),
    steps: localizedSteps,
  };
}
