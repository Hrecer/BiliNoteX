import {
  ArrowLeft,
  BotMessageSquare,
  Captions,
  HardDriveDownload,
  Activity,
  HardDrive,
} from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import SettingsNavItem, { IMenuProps } from '@/routes/settings/SettingsNavItem'

const SettingsNav = () => {
  const navigate = useNavigate()
  const menuList: IMenuProps[] = [
    {
      id: 'model',
      name: 'AI 模型设置',
      icon: <BotMessageSquare />,
      path: '/settings/model',
    },
    {
      id: 'transcriber',
      name: '音频转写配置',
      icon: <Captions />,
      path: '/settings/transcriber',
    },
    {
      id: 'download',
      name: '下载配置',
      icon: <HardDriveDownload />,
      path: '/settings/download',
    },
    {
      id: 'monitor',
      name: '部署监控',
      icon: <Activity />,
      path: '/settings/monitor',
    },
    {
      id: 'storage',
      name: '存储维护',
      icon: <HardDrive />,
      path: '/settings/storage',
    },
  ]
  return (
    <div className="relative flex h-full flex-col">
      <button type="button" onClick={() => navigate('/')} className="press-back-link">
        <ArrowLeft className="h-4 w-4" />
        <span>返回首页</span>
      </button>

      <div className="px-2">
        <span className="press-side-label !px-0">SETTINGS · PREFERENCES</span>
        <h1 className="press-settings-title">设置</h1>
        <p className="press-settings-sub">全局配置与模型设置</p>
      </div>

      <nav className="press-nav mt-8">
        {menuList.map(item => (
          <SettingsNavItem key={item.id} menuItem={item} />
        ))}
      </nav>
    </div>
  )
}
export default SettingsNav
