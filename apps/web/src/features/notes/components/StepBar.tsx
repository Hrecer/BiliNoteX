import { FC } from 'react'

interface Step {
  label: string
  key: string
}

interface StepBarProps {
  steps: Step[]
  currentStep: string
}

const StepBar: FC<StepBarProps> = ({ steps, currentStep }) => {
  const currentIndex = steps.findIndex(step => step.key === currentStep)
  // 任务刚创建时状态可能是 PENDING，先把「解析视频」标为当前工序
  const activeIndex = currentIndex === -1 ? 0 : currentIndex
  const total = steps.length

  return (
    <div className="press-stepbar">
      <div className="press-stepbar-meta">
        <span className="press-stepbar-title">工序进度</span>
        <span className="press-stepbar-count">
          STEP {activeIndex + 1} / {total}
        </span>
      </div>
      <div className="press-stepbar-list" role="list" aria-label="生成进度">
        {steps.map((step, index) => {
          const isDone = index < activeIndex
          const isCurrent = index === activeIndex
          const status = isDone ? 'DONE' : isCurrent ? 'NOW' : 'WAIT'
          return (
            <div
              key={step.key}
              role="listitem"
              aria-current={isCurrent ? 'step' : undefined}
              className={`press-step ${isDone ? 'is-done' : ''} ${isCurrent ? 'is-current' : ''}`}
            >
              <span className="press-step-status">{status}</span>
              <span className="press-step-mark">{index + 1}</span>
              <span className="press-step-label">{step.label}</span>
            </div>
          )
        })}
      </div>
    </div>
  )
}

export default StepBar
