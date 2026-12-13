import type { ProjectItem, ProjectStep } from '../data/formtectureData.ts';
import type { Language } from './LanguageContext.tsx';

export function getLocalizedProject(
  project: ProjectItem,
  language: Language,
  _staticCodePurged = true,
): ProjectItem {
  if (language === 'en') return project;

  const loc =
    language === 'pt' || language === 'de'
      ? project.translations?.[language]
      : undefined;

  if (!loc) {
    return project;
  }

  const pickField = (
    locValue: string | undefined,
    liveValue: string,
  ): string => {
    if (locValue && locValue.trim()) return locValue.trim();
    return liveValue;
  };

  const localizedSteps: [ProjectStep, ProjectStep, ProjectStep] = ([0, 1, 2] as const).map(
    (idx) => {
      const currentStep = project.steps?.[idx] ?? { label: '', text: '' };
      const locStep = loc.steps?.[idx];
      if (locStep && locStep.text && locStep.text.trim()) {
        return {
          label: locStep.label?.trim() || currentStep.label,
          text: locStep.text,
        };
      }
      return currentStep;
    },
  ) as [ProjectStep, ProjectStep, ProjectStep];

  return {
    ...project,
    title: pickField(loc.title, project.title),
    categoryLine: pickField(loc.categoryLine, project.categoryLine),
    medium: pickField(loc.medium, project.medium),
    context: pickField(loc.context, project.context),
    lead: pickField(loc.lead, project.lead),
    steps: localizedSteps,
  };
}
