import SignInPage from './components/SigninPage'
import { Message } from '@/components/form-message'

async function page(props: {
  searchParams: Promise<Message>;
}) {
  const searchParams = await props.searchParams;
  return (
    <SignInPage searchParams={Promise.resolve(searchParams)} />
  )
}

export default page