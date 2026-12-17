import { useForm } from 'react-hook-form'
import { z } from 'zod'
import { zodResolver } from '@hookform/resolvers/zod'
import {
  Form,
  FormField,
  FormItem,
  FormLabel,
  FormControl,
  FormMessage,
} from '@/components/ui/form'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { useEffect, useState } from 'react'
import { Save } from 'lucide-react'
import PressSpinner from '@/components/PressSpinner'
import toast from 'react-hot-toast'
import { getDownloaderCookie, updateDownloaderCookie } from '@/lib/api/downloader'
import { useParams } from 'react-router-dom'
import { videoPlatforms } from '@/constants/platform'

const CookieSchema = z.object({
  cookie: z.string().min(10, '请填写有效 Cookie'),
})

const DownloaderForm = () => {
  const form = useForm<z.infer<typeof CookieSchema>>({
    resolver: zodResolver(CookieSchema),
    defaultValues: { cookie: '' },
  })
  const { id } = useParams()
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const loadCookie = async (platformId: string) => {
      setLoading(true)
      try {
        const res = await getDownloaderCookie(platformId)
        const cookie = res?.cookie || ''
        form.reset({ cookie })
      } catch (e) {
        toast.error('加载 Cookie 失败: ' + e)
        form.reset({ cookie: '' })
      } finally {
        setLoading(false)
      }
    }

    if (id) loadCookie(id)
  }, [id, form])

  const onSubmit = async (values: z.infer<typeof CookieSchema>) => {
    if (!id) return
    try {
      await updateDownloaderCookie({
        platform: id,
        cookie: values.cookie
      })
      toast.success('保存成功')
    } catch {
      toast.error('保存失败')
    }
  }

  const platform = videoPlatforms.find(item => item.value === id)
  const platformLabel = platform?.label
  const PlatformLogo = platform?.logo

  return (
    <section className="download-editor">
      <header className="download-editor-head">
        <div className="download-editor-mark">
          {PlatformLogo && (
            <span className="download-editor-icon">
              <PlatformLogo />
            </span>
          )}
          <span className="press-eyebrow !mb-0 !text-white/65">PLATFORM COOKIE</span>
        </div>
        <h2 className="download-editor-title">设置{platformLabel}下载器 Cookie</h2>
        <p className="download-editor-sub">Cookie 仅保存在本地下载配置中。</p>
      </header>

      <div className="download-editor-body">
        {loading ? (
          <div className="download-loading">
            <PressSpinner className="size-4" />
            加载中...
          </div>
        ) : (
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="download-form">
              <FormField
                control={form.control}
                name="cookie"
                render={({ field }) => (
                  <FormItem className="download-field">
                    <FormLabel className="download-field-label">Cookie</FormLabel>
                    <FormControl>
                      <Input {...field} className="!h-11" placeholder="输入 Cookie" />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <div className="download-form-actions">
                <Button type="submit" size="lg" className="min-w-[168px]">
                  <Save className="mr-2 h-4 w-4" />
                  保存
                </Button>
              </div>
            </form>
          </Form>
        )}
      </div>
    </section>
  )
}

export default DownloaderForm
