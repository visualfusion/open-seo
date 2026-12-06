import type { ReactNode } from "react";
import { Panel } from "@/client/components/optic";
import { useLocale } from "@/client/lib/i18n";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/client/components/ui/tooltip";

export function OnboardingCard({
  step,
  steps,
  onStepChange,
  disabled,
  children,
}: {
  step: number;
  steps: string[];
  onStepChange: (index: number) => void;
  disabled: boolean;
  children: ReactNode;
}) {
  const { t } = useLocale();
  return (
    <div className="w-full max-w-xl py-8">
      <div className="o-ob-brand">
        <img src="/transparent-logo.png" alt="" />
        OpenSEO
      </div>
      <Panel as="main" className="o-ob-card">
        <nav
          className="o-ob-steps"
          aria-label={t("auth.onboarding.steps_aria")}
        >
          {steps.map((label, index) => (
            <Tooltip key={label}>
              <TooltipTrigger
                render={<button type="button" />}
                aria-label={t("auth.onboarding.step_aria", {
                  step: index + 1,
                  label,
                })}
                aria-current={index === step - 1 ? "step" : undefined}
                disabled={disabled}
                onClick={() => onStepChange(index)}
              >
                <span />
              </TooltipTrigger>
              <TooltipContent>{label}</TooltipContent>
            </Tooltip>
          ))}
        </nav>
        {children}
      </Panel>
    </div>
  );
}
