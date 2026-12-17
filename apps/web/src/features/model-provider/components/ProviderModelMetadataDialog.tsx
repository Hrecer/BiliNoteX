import { useRef, type KeyboardEvent } from "react";
import { Pencil } from "lucide-react";
import { Button } from "@/features/model-provider/ui/compact-button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/features/model-provider/ui/compact-input";
import { isImeComposingKeyEvent, TECHNICAL_INPUT_ATTRIBUTES, useModelProviderIntl } from "@/features/model-provider/i18n/messages";
import type {
  ProviderModelDraftValues,
  ProviderModelDraftCommitResult,
} from "@/features/model-provider/hooks/draft";
import { BooleanModelOption } from "@/features/model-provider/components/ProviderModelMetadataFields";
import { ModelSettingsGroup } from "@/features/model-provider/components/ProviderModelSettingsGroups";
import {
  ProviderModelMetadataDialogActions,
  ModelConfigDraftFeedback,
  ModelConfigRestoreButton,
} from "@/features/model-provider/components/ProviderModelMetadataDialogActions";
import { modelEditorControlStyle } from "@/features/model-provider/utils/modelEditorControlStyle";

const REASONING_LEVELS = [
  { value: "minimal", labelId: "settings.modelProvider.reasoningLevel.minimal" },
  { value: "low", labelId: "settings.modelProvider.reasoningLevel.low" },
  { value: "medium", labelId: "settings.modelProvider.reasoningLevel.medium" },
  { value: "high", labelId: "settings.modelProvider.reasoningLevel.high" },
  { value: "xhigh", labelId: "settings.modelProvider.reasoningLevel.xhigh" },
  { value: "max", labelId: "settings.modelProvider.reasoningLevel.max" },
] as const;

export function ProviderModelMetadataDialog({
  mode = "edit",
  open,
  draft,
  draftErrorMessage,
  onOpenChange,
  onDraftChange,
  onRestore,
  onCommit,
  modelIdReadOnly = false,
  saving = false,
}: {
  mode?: "add" | "edit";
  open: boolean;
  draft: ProviderModelDraftValues;
  draftErrorMessage: string | null;
  draftErrorField?: Extract<ProviderModelDraftCommitResult, { status: "invalid" }>["field"] | null;
  onOpenChange: (open: boolean) => void;
  onDraftChange: (patch: Partial<ProviderModelDraftValues>) => void;
  onRestore?: () => void;
  onCommit: () => boolean | Promise<boolean>;
  modelIdReadOnly?: boolean;
  saving?: boolean;
}) {
  const { intl } = useModelProviderIntl();
  const compositionActiveRef = useRef(false);
  const commit = async () => {
    await onCommit();
  };
  const editModelLabel = intl.formatMessage({ id: "settings.modelProvider.editModel" });

  const handleTechnicalInputKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key !== "Enter") return;
    if (
      isImeComposingKeyEvent({
        compositionActive: compositionActiveRef.current,
        nativeEvent: event.nativeEvent,
      })
    ) {
      return;
    }
    event.preventDefault();
    void commit();
  };
  const handleCompositionStart = () => {
    compositionActiveRef.current = true;
  };
  const handleCompositionEnd = () => {
    compositionActiveRef.current = false;
  };

  const toggleReasoningMode = () => {
    const enabled = !(draft.reasoningEnabledValue ?? false);
    onDraftChange(
      enabled
        ? { reasoningEnabledValue: true }
        : { reasoningEnabledValue: false, reasoningLevelValuesValue: [] },
    );
  };

  const toggleReasoningLevel = (value: string) => {
    const selected = draft.reasoningLevelValuesValue.includes(value);
    const canonical = REASONING_LEVELS.map((level) => level.value);
    const canonicalValues = canonical.filter(
      (level) => level === value || draft.reasoningLevelValuesValue.includes(level),
    );
    const extraValues = draft.reasoningLevelValuesValue.filter(
      (level) => !canonical.includes(level as (typeof canonical)[number]),
    );
    const next = selected
      ? draft.reasoningLevelValuesValue.filter((level) => level !== value)
      : [...canonicalValues, ...extraValues];
    onDraftChange({
      reasoningEnabledValue: next.length > 0,
      reasoningLevelValuesValue: next,
    });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      {mode === "edit" ? (
        <DialogTrigger asChild>
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            className="shrink-0 p-0"
            aria-label={editModelLabel}
          >
            <Pencil className="size-3.5 text-foreground-subtle" />
          </Button>
        </DialogTrigger>
      ) : null}
      <DialogContent
        className="model-provider-ui max-h-[min(48rem,calc(100vh-4rem))] max-w-2xl grid-rows-[auto_minmax(0,1fr)_auto_auto] overflow-clip p-5 text-foreground"
        data-no-model-drag="true"
      >
        <DialogHeader className="pr-8">
          <DialogTitle className="truncate text-ui-base font-medium">
            {intl.formatMessage({
              id:
                mode === "add"
                  ? "settings.modelProvider.addModel"
                  : "settings.modelProvider.editModel",
            })}
          </DialogTitle>
          <DialogDescription className="sr-only">
            {intl.formatMessage({ id: "settings.modelProvider.editModelDescription" })}
          </DialogDescription>
        </DialogHeader>
        <div
          inert={saving}
          className="min-h-0 min-w-0 -mr-3 -ml-1.5 space-y-4 overflow-y-auto pl-1.5 pr-4"
          data-model-settings-scroll="true"
        >
          <ModelSettingsGroup group="basic">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="min-w-0">
                <label className="mb-1 block text-ui-base text-foreground-subtle">
                  {intl.formatMessage({ id: "settings.modelProvider.modelId" })}
                </label>
                <Input
                  {...TECHNICAL_INPUT_ATTRIBUTES}
                  type="text"
                  autoFocus={mode === "add"}
                  size="lg"
                  className={modelEditorControlStyle(false)}
                  readOnly={modelIdReadOnly}
                  value={draft.idValue}
                  placeholder={intl.formatMessage({ id: "settings.modelProvider.modelId" })}
                  onChange={(event) => onDraftChange({ idValue: event.target.value })}
                  onCompositionStart={handleCompositionStart}
                  onCompositionEnd={handleCompositionEnd}
                  onKeyDown={handleTechnicalInputKeyDown}
                />
              </div>
              <div className="min-w-0">
                <label className="mb-1 block text-ui-base text-foreground-subtle">
                  {intl.formatMessage({ id: "settings.modelProvider.displayName" })}
                </label>
                <Input
                  type="text"
                  size="lg"
                  value={draft.displayNameValue}
                  placeholder={draft.idValue}
                  onChange={(event) => onDraftChange({ displayNameValue: event.target.value })}
                  onCompositionStart={handleCompositionStart}
                  onCompositionEnd={handleCompositionEnd}
                  onKeyDown={handleTechnicalInputKeyDown}
                />
              </div>
            </div>
          </ModelSettingsGroup>
          <ModelSettingsGroup group="capabilities">
            <div>
              <div className="mb-1 block text-ui-base text-foreground-subtle">
                {intl.formatMessage({ id: "settings.modelProvider.capabilities" })}
              </div>
              <div className="flex flex-wrap gap-2">
                <BooleanModelOption
                  label={intl.formatMessage({ id: "settings.modelProvider.vision" })}
                  selected={draft.inputFormatValue.supportsImage ?? false}
                  onToggle={() =>
                    onDraftChange({
                      inputFormatValue: {
                        ...draft.inputFormatValue,
                        supportsImage: !(draft.inputFormatValue.supportsImage ?? false),
                      },
                    })
                  }
                />
                <BooleanModelOption
                  label={intl.formatMessage({ id: "settings.modelProvider.reasoningMode" })}
                  selected={draft.reasoningEnabledValue ?? false}
                  onToggle={toggleReasoningMode}
                />
              </div>
            </div>
          </ModelSettingsGroup>
          <ModelSettingsGroup group="reasoning">
            <div>
              <div className="mb-1 block text-ui-base text-foreground-subtle">
                {intl.formatMessage({ id: "settings.modelProvider.thinkingLevels" })}
              </div>
              <div className="flex flex-wrap gap-2">
                {REASONING_LEVELS.map((level) => (
                  <BooleanModelOption
                    key={level.value}
                    label={intl.formatMessage({ id: level.labelId })}
                    selected={draft.reasoningLevelValuesValue.includes(level.value)}
                    onToggle={() => toggleReasoningLevel(level.value)}
                  />
                ))}
              </div>
            </div>
          </ModelSettingsGroup>
        </div>
        <ModelConfigDraftFeedback error={draftErrorMessage} />
        <ProviderModelMetadataDialogActions
          leadingAction={<ModelConfigRestoreButton disabled={saving} onRestore={onRestore} />}
          saveLabel={intl.formatMessage({ id: "common.save" })}
          cancelLabel={intl.formatMessage({ id: "common.cancel" })}
          saving={saving}
          onSave={() => void commit()}
          onCancel={() => onOpenChange(false)}
        />
      </DialogContent>
    </Dialog>
  );
}
