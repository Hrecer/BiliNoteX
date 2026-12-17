import { Outlet } from 'react-router-dom'
import Options from '@/routes/settings/pages/downloaders/DownloaderForm/Options'

const Downloader = () => {
  return (
    <div className="h-full overflow-y-auto bg-paper">
      <div className="mx-auto max-w-6xl p-6 lg:p-8">
        <Options />
        <Outlet />
      </div>
    </div>
  )
}
export default Downloader
