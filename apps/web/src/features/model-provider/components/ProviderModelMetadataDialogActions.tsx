import { CircleAlertIcon, CheckCircle2Icon, RotateCcw } from "lucide-react";
import type { ReactNode } from "react";
import { Button } from "@/features/model-provider/ui/compact-button";
import PressSpinner from "@/components/PressSpinner";
import { useModelProviderIntl } from "@/features/model-provider/i18n/messages";

export function ModelConfigRestoreButton({
  disabled,
  onRestore,
}: {
  disabled: boolean;
  onRestore?: () => void;
}) {
  const { intl } = useModelProviderIntl();
  return (
    <Button
      type="button"
      className="press-btn is-outline shrink-0"
      disabled={disabled}
      onClick={onRestore}
    >
      <RotateCcw className="size-4" aria-hidden="true" />
      {intl.formatMessage({ id: "settings.modelProvider.resetForm" })}
    </Button>
  );
}

export function ModelConfigDraftFeedback({
  error,
  matched,
}: {
  error?: string | null;
  matched?: boolean;
}) {
  const { intl } = useModelProviderIntl();
  if (!error && !matched) return null;
  const Icon = error ? CircleAlertIcon : CheckCircle2Icon;
  return (
    <div
      role={error ? "alert" : "status"}
      className={
        error
          ? "flex min-h-10 items-center gap-2 rounded-lg border border-line bg-destructive/10 px-3 py-2 text-destructive"
          : "flex min-h-10 items-center gap-2 rounded-lg border border-line bg-success/10 px-3 py-2 text-success"
      }
    >
      <Icon className="size-4 shrink-0" aria-hidden="true" />
      <span className="text-ui-sm font-medium">
        {error ?? intl.formatMessage({ id: "settings.modelProvider.modelDefaultsLoaded" })}
      </span>
    </div>
  );
}

export function ProviderModelMetadataDialogActions({
  saveLabel,
  cancelLabel,
  saving,
  onSave,
  onCancel,
  leadingAction,
}: {
  saveLabel: string;
  cancelLabel: string;
  saving: boolean;
  onSave: () => void;
  onCancel: () => void;
  leadingAction?: ReactNode;
}) {
  return (
    <div data-model-settings-footer="true" className="flex items-center justify-between gap-2 pt-1">
      {leadingAction}
      <div className="flex items-center gap-3">
        <Button
          type="button"
          className="press-btn is-outline min-w-[96px]"
          disabled={saving}
          onClick={onCancel}
        >
          {cancelLabel}
        </Button>
        <Button
          type="button"
          className="press-btn is-dark min-w-[96px]"
          disabled={saving}
          onClick={onSave}
        >
          {saving ? <PressSpinner className="size-3.5" accent="var(--yellow)" /> : null}
          {saveLabel}
        </Button>
      </div>
    </div>
  );
}
