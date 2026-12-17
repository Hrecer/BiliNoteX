import { type KeyboardEvent as ReactKeyboardEvent, type ReactNode } from 'react'
import type { ProviderConfigObject } from '@/features/model-provider/services/providerTypes'
import {
  TID_MODEL_PROVIDER_NAME_EDIT_BUTTON,
  TID_MODEL_PROVIDER_NAME_INPUT,
} from '@/features/model-provider/utils/domIds'
import { Pencil, Trash2 } from 'lucide-react'
import { Button } from '@/features/model-provider/ui/compact-button'
import { Input } from '@/features/model-provider/ui/compact-input'
import { useModelProviderIntl, TECHNICAL_INPUT_ATTRIBUTES } from '@/features/model-provider/i18n/messages'
import { ProviderLogo } from '@/features/model-provider/components/ProviderLogo'

export function ProviderCardHeader({
  providerName,
  logo,
  editingName,
  nameValue,
  nameEditable = true,
  onNameChange,
  onNameBlur,
  onNameKeyDown,
  onNameCompositionEnd,
  onNameCompositionStart,
  onStartEditName,
  onDelete,
  actionsVisible = true,
  providerToggle,
}: {
  providerName: string;
  logo?: ProviderConfigObject["logo"];
  editingName: boolean;
  nameValue: string;
  nameEditable?: boolean;
  onNameChange: (value: string) => void;
  onNameBlur: () => void;
  onNameKeyDown: (event: ReactKeyboardEvent) => void;
  onNameCompositionEnd?: () => void;
  onNameCompositionStart?: () => void;
  onStartEditName: () => void;
  onDelete?: () => void;
  actionsVisible?: boolean;
  providerToggle?: ReactNode;
}) {
  const { intl } = useModelProviderIntl();
  const secondaryActionsVisible = actionsVisible && (nameEditable || Boolean(onDelete));

  return (
    <div className="provider-head" data-testid="model-provider-header">
      <div className="relative z-[1] flex min-w-0 items-center gap-3">
        <span className="provider-head-logo">
          <ProviderLogo logo={logo} className="size-5" />
        </span>
        {editingName ? (
          <Input
            {...TECHNICAL_INPUT_ATTRIBUTES}
            autoFocus
            data-testid={TID_MODEL_PROVIDER_NAME_INPUT}
            type="text"
            size="lg"
            className="w-auto min-w-0 text-ui-lg font-semibold"
            value={nameValue}
            onChange={(event) => onNameChange(event.target.value)}
            onCompositionEnd={onNameCompositionEnd}
            onCompositionStart={onNameCompositionStart}
            onBlur={onNameBlur}
            onKeyDown={onNameKeyDown}
          />
        ) : (
          <div className="min-w-0 truncate text-[22px] font-black leading-tight tracking-[-0.02em] text-white">
            {providerName}
          </div>
        )}
      </div>
      <div className="relative z-[1] flex shrink-0 items-center gap-2">
        {providerToggle}
        {secondaryActionsVisible ? (
          <div className="provider-head-actions">
            {nameEditable && !editingName ? (
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="provider-head-action"
                data-testid={TID_MODEL_PROVIDER_NAME_EDIT_BUTTON}
                aria-label={intl.formatMessage({ id: "settings.modelProvider.renameProvider" })}
                onClick={onStartEditName}
              >
                <Pencil aria-hidden="true" />
                <span>重命名</span>
              </Button>
            ) : null}
            {onDelete ? (
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="provider-head-action is-danger"
                aria-label={intl.formatMessage({ id: "common.delete" })}
                onClick={onDelete}
              >
                <Trash2 aria-hidden="true" />
                <span>删除</span>
              </Button>
            ) : null}
          </div>
        ) : null}
      </div>
    </div>
  );
}
