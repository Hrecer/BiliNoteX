import PlatformCard from './PlatformCard'
import { videoPlatforms } from '@/constants/platform'

const Options = () => {
  return (
    <div>
      <div className="press-page-head">
        <div>
          <span className="press-eyebrow">DOWNLOADERS</span>
          <h1 className="press-title">下载配置</h1>
          <p className="press-subtitle">为各视频平台配置下载 Cookie</p>
        </div>
      </div>
      <div className="download-platform-grid">
        {videoPlatforms
          .filter(provider => provider.value !== 'local')
          .map(provider => (
            <PlatformCard
              key={provider.value}
              providerName={provider.label}
              Icon={provider.logo}
              id={provider.value}
            />
          ))}
      </div>
    </div>
  )
}
export default Options
