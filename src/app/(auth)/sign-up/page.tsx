import SignupPage from './components/SignupPage'
import { Message } from '@/components/form-message'

async function page(props: {
  searchParams: Promise<Message>;
}) {
  const searchParams = await props.searchParams;
  return (
    <SignupPage searchParams={Promise.resolve(searchParams)} />
  )
}

export default page