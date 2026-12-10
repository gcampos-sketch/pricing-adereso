import { createServerFn } from '@tanstack/react-start';
import { requireMfa } from './require-mfa';
import { assistantQuestionSchema } from './dashboard-assistant';

export const getDashboardAssistantAvailability = createServerFn({ method: 'GET' })
  .middleware([requireMfa])
  .handler(async () => {
    const { dashboardAssistantConfigured } = await import('./dashboard-assistant.server');
    return dashboardAssistantConfigured();
  });

export const askDashboardAssistant = createServerFn({ method: 'POST' })
  .middleware([requireMfa])
  .inputValidator(assistantQuestionSchema)
  .handler(async ({ data, context }) => {
    const { answerDashboardQuestion } = await import('./dashboard-assistant.server');
    return answerDashboardQuestion(data, context.userId);
  });
