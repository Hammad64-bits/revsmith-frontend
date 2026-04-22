import { Tabs, TabsProps } from "antd";
import LiveActivity from "./LiveActivity";
import Analytics from "./Analytics";
import Configurations from "./Configurations";

const items: TabsProps["items"] = [
  {
    key: "1",
    label: (
      <span className="flex items-center gap-2">
        <i className="fi fi-rr-trend-up" aria-hidden="true" />
        <span>Live Activity</span>
      </span>
    ),
    children: <LiveActivity />,
  },
  {
    key: "2",
    label: (
      <span className="flex items-center gap-2">
        <i className="fi fi-rr-time" aria-hidden="true" />
        <span>Analytics</span>
      </span>
    ),
    children: <Analytics />,
  },
  {
    key: "3",
    label: (
      <span className="flex items-center gap-2">
        <i className="fi fi-rr-settings-sliders" aria-hidden="true" />
        <span>Configurations</span>
      </span>
    ),
    children: <Configurations />,
  },
];

function AnalyticsTabs() {
  return (
    <div className="w-full">
      <Tabs
        defaultActiveKey="2"
        rootClassName="custom-tabs"
        className="custom-tabs"
        items={items}
        destroyOnHidden
      />
    </div>
  );
}

export default AnalyticsTabs;