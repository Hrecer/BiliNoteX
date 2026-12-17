import toast from 'react-hot-toast'

export function useProviderDetailFeedback() {
  return {
    showFeedback: ({
      key,
      message,
      state,
      durationMs = 4000,
    }: {
      key?: string
      message: string
      state: 'pending' | 'success' | 'failure'
      durationMs?: number
      successEmphasis?: boolean
      dismissible?: boolean
      dismissLabel?: string
    }) => {
      if (state === 'pending') {
        toast.loading(message, { id: key })
      } else if (state === 'success') {
        toast.success(message, { id: key, duration: durationMs })
      } else {
        toast.error(message, { id: key, duration: durationMs })
      }
    },
    dismissFeedback: (key?: string) => {
      if (key) toast.dismiss(key)
    },
  }
}
