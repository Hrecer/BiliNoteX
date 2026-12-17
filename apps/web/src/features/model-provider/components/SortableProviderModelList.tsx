import type { ReactNode } from 'react'

export function SortableProviderModelList({
  modelIds,
  renderModel,
}: {
  modelIds: readonly string[]
  sortableModelIds?: readonly string[]
  onReorder?: (modelIds: string[]) => void
  renderModel: (modelId: string, index: number) => ReactNode
}) {
  return (
    <>
      {modelIds.map((modelId, index) => {
        const isLast = index === modelIds.length - 1
        return (
          <div
            key={modelId}
            data-model-provider-model-id={modelId}
            className={
              isLast ? 'min-w-0 border-b-0' : 'min-w-0 border-b border-line'
            }
          >
            {renderModel(modelId, index)}
          </div>
        )
      })}
    </>
  )
}
