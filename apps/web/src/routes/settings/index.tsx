import SettingLayout from '@/routes/settings/SettingsLayout'
import SettingsNav from '@/routes/settings/SettingsNav'

const SettingPage = () => {
  return (
    <div className="h-full w-full">
      <SettingLayout Menu={<SettingsNav />} />
    </div>
  )
}
export default SettingPage
