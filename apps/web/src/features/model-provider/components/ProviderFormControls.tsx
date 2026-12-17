import { useCallback, useMemo, useRef, useState } from "react";
import type { ProviderSettingsFormModel } from "@/features/model-provider/types";
import type { ModelConnectivityResult } from "@/features/model-provider/types";
import { Trash2, Unplug } from "lucide-react";
import { Button } from "@/features/model-provider/ui/compact-button";
import { ModelInputCapabilityBadge } from "@/features/model-provider/components/ProviderLogo";
import { Switch } from "@/features/model-provider/ui/compact-switch";
import { useModelProviderIntl } from "@/features/model-provider/i18n/messages";
import { useProviderModelDraft } from "@/features/model-provider/hooks/useProviderModelDraft";
import { ProviderModelMetadataDialog } from "@/features/model-provider/components/ProviderModelMetadataDialog";
import type { ModelConfigResolution } from "@/features/model-provider/services/providerTypes";
import { shouldShowModelVisionBadge } from "@/features/model-provider/components/ProviderLogo";
import { useProviderDetailFeedback } from "@/features/model-provider/components/ProviderDetailFeedback";
import PressSpinner from "@/components/PressSpinner";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";

export function ModelRowInput({
  model,
  providerId,
  providerName = providerId,
  providerEnabled = true,
  inputTestId,
  deleteTestId,
  onCommit,
  onResolveDraft,
  settingsRevision = 0,
  onDelete,
  onEnabledChange,
  onTest,
}: {
  model: ProviderSettingsFormModel;
  providerId: string;
  providerName?: string;
  providerEnabled?: boolean;
  inputTestId?: string;
  deleteTestId?: string;
  onCommit: (model: ProviderSettingsFormModel, basedOnRevision: number) => void | Promise<void>;
  onResolveDraft?: (
    nextModelId: string,
    personalConfig: ProviderSettingsFormModel["personalConfig"],
  ) => Promise<ModelConfigResolution>;
  settingsRevision?: number;
  onDelete?: () => void;
  onEnabledChange?: (enabled: boolean) => void;
  onTest?: (model: string) => Promise<ModelConnectivityResult>;
}) {
  const { intl } = useModelProviderIntl();
  const { showFeedback } = useProviderDetailFeedback();
  const [isTesting, setIsTesting] = useState(false);
  const [metadataDialogOpen, setMetadataDialogOpen] = useState(false);
  const [metadataSaving, setMetadataSaving] = useState(false);
  const metadataSavingRef = useRef(false);
  const [commitErrorMessage, setCommitErrorMessage] = useState<string | null>(null);
  const [draftBasedOnRevision, setDraftBasedOnRevision] = useState(settingsRevision);
  // 外部 View 每次投影会产生新对象；编辑事务固定打开时的模型与 revision，不能跟随对象刷新重置。
  const [editingModel, setEditingModel] = useState(model);
  const resolveDraftConfig = useMemo(
    () =>
      onResolveDraft
        ? async (modelId: string) => {
            const resolved = await onResolveDraft(modelId, model.personalConfig)
            return { config: resolved.config, matched: resolved.matched ?? false }
          }
        : undefined,
    [onResolveDraft, model.personalConfig],
  );
  const editor = useProviderModelDraft({
    model: editingModel,
    open: metadataDialogOpen,
    scopeKey: providerId,
    resolve: resolveDraftConfig,
  });
  const { draft } = editor;
  const [draftErrorField, setDraftErrorField] = useState<
    | "id"
    | "contextWindow"
    | "maxOutputTokens"
    | "inputFormat"
    | "reasoningLevelValues"
    | null
  >(null);

  const updateDraft = (patch: Parameters<typeof editor.change>[0]) => {
    editor.change(patch);
    setDraftErrorField(null);
  };
  // eslint-disable-next-line react-hooks/exhaustive-deps -- commitDraft 仅用于保存回调，editor 每次渲染新建，memo 化无收益且会被本规则反复提示
  const commitDraft = async (): Promise<boolean> => {
    const result = await editor.commit();
    if (result.status === "invalid") {
      setDraftErrorField(result.field);
      return false;
    }
    setDraftErrorField(null);
    await onCommit(result.model, draftBasedOnRevision);
    return true;
  };

  const cancelMetadataDialog = useCallback(() => {
    editor.reset(model);
    setDraftErrorField(null);
    setCommitErrorMessage(null);
    setMetadataDialogOpen(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- editor 每次渲染新建，加入依赖会让取消回调身份频繁变化；reset 通过内部 ref 已读取最新模型
  }, [model]);

  const openMetadataDialog = useCallback(() => {
    setEditingModel(model);
    editor.reset(model);
    setDraftErrorField(null);
    setCommitErrorMessage(null);
    setDraftBasedOnRevision(settingsRevision);
    setMetadataDialogOpen(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- editor 每次渲染新建，加入依赖会让打开回调身份频繁变化；reset 通过内部 ref 已读取最新模型
  }, [model, settingsRevision]);

  const handleMetadataDialogOpenChange = useCallback(
    (open: boolean) => {
      // 保存期间 Esc/遮罩不能结束并重开草稿，否则旧保存回包会关闭新一轮编辑。
      if (metadataSavingRef.current) return;
      if (!open) {
        cancelMetadataDialog();
        return;
      }
      openMetadataDialog();
    },
    [cancelMetadataDialog, openMetadataDialog],
  );

  const handleMetadataDialogCommit = useCallback(async (): Promise<boolean> => {
    if (metadataSavingRef.current) return false;
    metadataSavingRef.current = true;
    setMetadataSaving(true);
    setCommitErrorMessage(null);
    try {
      if (!(await commitDraft())) return false;
      setMetadataDialogOpen(false);
      return true;
    } catch (error) {
      setCommitErrorMessage(error instanceof Error ? error.message : String(error));
      return false;
    } finally {
      metadataSavingRef.current = false;
      setMetadataSaving(false);
    }
  }, [commitDraft]);

  const handleTest = useCallback(async () => {
    if (!onTest || isTesting || !providerEnabled) {
      return;
    }

    const modelId = draft.idValue.trim();
    const dedupeKey = `model-test:${providerId}:${modelId}`;
    showFeedback({
      key: dedupeKey,
      message: intl.formatMessage(
        { id: "settings.modelProvider.testModel.connectingWithIdentity" },
        { provider: providerName, model: modelId },
      ),
      state: "pending",
      durationMs: 0,
    });
    setIsTesting(true);
    try {
      const result = await onTest(modelId);
      if (result.success) {
        showFeedback({
          key: dedupeKey,
          message: intl.formatMessage(
            { id: "settings.modelProvider.testModel.successWithIdentity" },
            { provider: providerName, model: modelId },
          ),
          state: "success",
          successEmphasis: true,
          dismissible: true,
          dismissLabel: intl.formatMessage({ id: "common.close" }),
        });
      } else {
        const localizedReason =
          result.error.code === "provider-unavailable"
            ? intl.formatMessage({ id: "settings.modelProvider.testModel.providerUnavailable" })
            : result.error.code === "model-unavailable"
              ? intl.formatMessage({ id: "settings.modelProvider.testModel.modelUnavailable" })
              : result.error.message.trim();
        const reason =
          localizedReason || intl.formatMessage({ id: "settings.modelProvider.testModel.failed" });
        showFeedback({
          key: dedupeKey,
          message: intl.formatMessage(
            { id: "settings.modelProvider.testModel.failedWithIdentity" },
            { provider: providerName, model: modelId, reason },
          ),
          state: "failure",
          durationMs: 8_000,
          dismissible: true,
          dismissLabel: intl.formatMessage({ id: "common.close" }),
        });
      }
    } catch (error) {
      showFeedback({
        key: dedupeKey,
        message: intl.formatMessage(
          { id: "settings.modelProvider.testModel.failedWithIdentity" },
          {
            provider: providerName,
            model: modelId,
            reason:
              error instanceof Error
                ? error.message
                : intl.formatMessage({ id: "settings.modelProvider.testModel.failed" }),
          },
        ),
        state: "failure",
        durationMs: 8_000,
        dismissible: true,
        dismissLabel: intl.formatMessage({ id: "common.close" }),
      });
    } finally {
      setIsTesting(false);
    }
  }, [
    onTest,
    isTesting,
    draft.idValue,
    intl,
    providerId,
    providerName,
    providerEnabled,
    showFeedback,
  ]);

  const testIcon = isTesting ? (
    <PressSpinner className="size-3.5 text-foreground-subtle" />
  ) : (
    <Unplug className="size-3.5 text-foreground-subtle" />
  );
  const draftErrorMessage =
    commitErrorMessage ??
    (draftErrorField
      ? intl.formatMessage({
          id: `settings.modelProvider.modelMetadata.invalid.${draftErrorField}`,
        })
      : null);
  const shouldShowTestButton = Boolean(onTest);
  const testDisabled = !providerEnabled || isTesting || !draft.idValue.trim() || !onTest;
  const displayName = model.displayName?.trim() || model.modelId;
  const showModelId = displayName !== model.modelId;

  return (
    <div className="space-y-2 px-4 py-2.5">
      <div className="flex items-center gap-2">
        <div className="flex min-w-0 flex-1 items-center gap-2">
          <span
            data-testid={inputTestId}
            className={`min-w-0 truncate text-ui-base font-semibold text-ink${showModelId ? " max-w-[55%] shrink-0" : " flex-1 font-mono"}`}
          >
            {displayName}
          </span>
          {showModelId ? (
            <span
              className="min-w-0 flex-1 truncate text-[12px] font-semibold text-ink-3"
              title={model.modelId}
            >
              {model.modelId}
            </span>
          ) : null}
          {shouldShowModelVisionBadge(
            model.modelId,
            model.config.properties?.inputFormat?.supportsImage,
          ) ? (
            <ModelInputCapabilityBadge />
          ) : null}
        </div>
        {shouldShowTestButton ? (
          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                className="shrink-0 p-0"
                disabled={testDisabled}
                aria-label={intl.formatMessage({
                  id: providerEnabled
                    ? "settings.modelProvider.testModel"
                    : "settings.modelProvider.testModel.enableProviderFirst",
                })}
                onMouseDown={(event) => {
                  event.preventDefault();
                }}
                onClick={handleTest}
              >
                {testIcon}
              </Button>
            </TooltipTrigger>
            <TooltipContent>
              {intl.formatMessage({
                id: providerEnabled
                  ? "settings.modelProvider.testModel"
                  : "settings.modelProvider.testModel.enableProviderFirst",
              })}
            </TooltipContent>
          </Tooltip>
        ) : null}
        <ProviderModelMetadataDialog
          onRestore={() => {
            setDraftErrorField(null);
            setCommitErrorMessage(null);
            void editor
              .restore()
              .catch((error) =>
                setCommitErrorMessage(error instanceof Error ? error.message : String(error)),
              );
          }}
          mode="edit"
          open={metadataDialogOpen}
          draft={draft}
          draftErrorMessage={draftErrorMessage}
          draftErrorField={draftErrorField}
          onOpenChange={handleMetadataDialogOpenChange}
          onDraftChange={updateDraft}
          onCommit={handleMetadataDialogCommit}
          saving={metadataSaving}
          modelIdReadOnly={model.builtin}
        />
        {onDelete ? (
          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                className="shrink-0 text-foreground-subtle"
                data-testid={deleteTestId}
                aria-label={intl.formatMessage({ id: "settings.modelProvider.delete" })}
                onMouseDown={(event) => {
                  // 输入框聚焦时点击删除会先触发 blur 保存，父层刷新后原按钮的 click 会丢失。
                  event.preventDefault();
                }}
                onClick={onDelete}
              >
                <Trash2 className="size-3.5" />
              </Button>
            </TooltipTrigger>
            <TooltipContent>{intl.formatMessage({ id: "settings.modelProvider.delete" })}</TooltipContent>
          </Tooltip>
        ) : null}
        {onEnabledChange ? (
          <Switch
            size="sm"
            checked={model.config.enabled !== false}
            aria-label={intl.formatMessage({
              id:
                model.config.enabled === false
                  ? "settings.modelProvider.enableAction"
                  : "settings.modelProvider.disableAction",
            })}
            onCheckedChange={onEnabledChange}
          />
        ) : null}
      </div>
    </div>
  );
}
