import { db } from './db';

export interface AlertTriggerContext {
  ruleName: string;
  metric: string;
  threshold: number;
  actualValue: number | string;
  timeWindowSec: number;
  workspaceName: string;
  webhookUrl: string;
}

/**
 * Dispatch a formatted Slack incident notification payload
 */
export async function dispatchSlackAlert(context: AlertTriggerContext): Promise<boolean> {
  const payload = {
    text: `🚨 *[LLM Watchdog Alert]* ${context.ruleName} breached!`,
    attachments: [
      {
        color: '#F43F5E', // Rose red for incident
        blocks: [
          {
            type: 'header',
            text: {
              type: 'plain_text',
              text: `🚨 LLM Dependency Alert: ${context.ruleName}`,
              emoji: true,
            },
          },
          {
            type: 'section',
            fields: [
              {
                type: 'mrkdwn',
                text: `*Workspace:*\n${context.workspaceName}`,
              },
              {
                type: 'mrkdwn',
                text: `*Metric:*\n\`${context.metric}\``,
              },
              {
                type: 'mrkdwn',
                text: `*Breached Value:*\n*${context.actualValue}*`,
              },
              {
                type: 'mrkdwn',
                text: `*Threshold Configured:*\n${context.threshold} (${context.timeWindowSec}s window)`,
              },
            ],
          },
          {
            type: 'context',
            elements: [
              {
                type: 'mrkdwn',
                text: `Triggered at ${new Date().toUTCString()} • Monitored via *LLM Watchdog*`,
              },
            ],
          },
        ],
      },
    ],
  };

  try {
    // If testing with a real Slack webhook URL (https://hooks.slack.com/services/...)
    if (context.webhookUrl.startsWith('https://hooks.slack.com') || context.webhookUrl.startsWith('https://discord.com')) {
      const res = await fetch(context.webhookUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      return res.ok;
    } else {
      // Mock / internal webhook log
      console.log(`[AlertEngine] Simulated Webhook Sent to ${context.webhookUrl}:`, JSON.stringify(payload, null, 2));
      return true;
    }
  } catch (error) {
    console.error('[AlertEngine] Failed to dispatch webhook alert:', error);
    return false;
  }
}

/**
 * Evaluate active rules for a workspace against recent traces
 */
export async function evaluateWorkspaceAlerts(workspaceId: string): Promise<void> {
  try {
    const rules = await db.alertRule.findMany({
      where: {
        workspaceId,
        isEnabled: true,
      },
      include: {
        workspace: true,
      },
    });

    if (rules.length === 0) return;

    for (const rule of rules) {
      const windowStart = new Date(Date.now() - rule.timeWindowSec * 1000);

      // Prevent spamming alerts within 5 minutes of previous trigger
      if (rule.lastTriggered && Date.now() - rule.lastTriggered.getTime() < 300 * 1000) {
        continue;
      }

      let shouldTrigger = false;
      let actualValue: number | string = 0;

      if (rule.metric === 'STATUS_429') {
        const count429 = await db.telemetryTrace.count({
          where: {
            workspaceId,
            statusCode: 429,
            timestamp: { gte: windowStart },
          },
        });
        if (count429 >= rule.threshold) {
          shouldTrigger = true;
          actualValue = `${count429} rate limit (429) errors`;
        }
      } else if (rule.metric === 'SCHEMA_FAILURE') {
        const schemaFailures = await db.telemetryTrace.count({
          where: {
            workspaceId,
            schemaValid: false,
            statusCode: 200,
            timestamp: { gte: windowStart },
          },
        });
        if (schemaFailures >= rule.threshold) {
          shouldTrigger = true;
          actualValue = `${schemaFailures} invalid JSON schema responses`;
        }
      } else if (rule.metric === 'LATENCY_P95') {
        const recentTraces = await db.telemetryTrace.findMany({
          where: {
            workspaceId,
            statusCode: 200,
            timestamp: { gte: windowStart },
          },
          select: { latencyMs: true },
          orderBy: { latencyMs: 'asc' },
        });

        if (recentTraces.length >= 3) {
          const p95Idx = Math.floor(recentTraces.length * 0.95);
          const p95 = recentTraces[p95Idx].latencyMs;
          if (p95 > rule.threshold) {
            shouldTrigger = true;
            actualValue = `${Math.round(p95)}ms P95 latency`;
          }
        }
      } else if (rule.metric === 'ERROR_RATE') {
        const total = await db.telemetryTrace.count({
          where: { workspaceId, timestamp: { gte: windowStart } },
        });
        if (total >= 5) {
          const errors = await db.telemetryTrace.count({
            where: {
              workspaceId,
              statusCode: { gte: 400 },
              timestamp: { gte: windowStart },
            },
          });
          const errorRate = (errors / total) * 100;
          if (errorRate > rule.threshold) {
            shouldTrigger = true;
            actualValue = `${errorRate.toFixed(1)}% error rate`;
          }
        }
      }

      if (shouldTrigger) {
        console.warn(`[AlertEngine] Triggering alert rule "${rule.name}" for workspace ${rule.workspace.name}`);
        await dispatchSlackAlert({
          ruleName: rule.name,
          metric: rule.metric,
          threshold: rule.threshold,
          actualValue,
          timeWindowSec: rule.timeWindowSec,
          workspaceName: rule.workspace.name,
          webhookUrl: rule.webhookUrl,
        });

        await db.alertRule.update({
          where: { id: rule.id },
          data: { lastTriggered: new Date() },
        });
      }
    }
  } catch (err) {
    console.error('[AlertEngine] Error evaluating alerts:', err);
  }
}
