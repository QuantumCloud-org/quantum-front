import { Card, CardContent } from '@/components/ui/card'
import { ContentSection } from '../components/content-section'
import { ChangePasswordForm } from './change-password-form'

export function SettingsPassword() {
  return (
    <ContentSection>
      <Card className='max-w-md border-border/70 shadow-sm'>
        <CardContent>
          <ChangePasswordForm />
        </CardContent>
      </Card>
    </ContentSection>
  )
}
