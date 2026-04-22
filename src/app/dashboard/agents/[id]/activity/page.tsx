import AgentActivity from './components/AgentActivity';

export default function Page({ params }: { params: { id: string } }) {
  return <AgentActivity params={{ id: params.id }} />;
}