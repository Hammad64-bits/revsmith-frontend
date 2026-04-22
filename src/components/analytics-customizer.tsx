"use client";

import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Settings, LayoutDashboard, Plus, Save, X } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";

// Define types for our metrics and templates
type MetricConfig = {
  id: string;
  name: string;
  enabled: boolean;
  category: "key" | "chart" | "additional";
  description?: string;
  customizable?: boolean;
  customOptions?: Record<string, any>;
};

type DashboardTemplate = {
  id: string;
  name: string;
  description: string;
  metrics: Record<string, boolean>;
};

export default function AnalyticsCustomizer() {
  const [open, setOpen] = useState(false);
  const [templateDialogOpen, setTemplateDialogOpen] = useState(false);
  const [newTemplateName, setNewTemplateName] = useState("");
  const [newTemplateDescription, setNewTemplateDescription] = useState("");
  const [activeTemplate, setActiveTemplate] = useState("default");
  const [customMetricName, setCustomMetricName] = useState("");
  const [customMetricCategory, setCustomMetricCategory] = useState<
    "key" | "chart" | "additional"
  >("key");

  // Available metrics with more detailed configuration
  const [availableMetrics, setAvailableMetrics] = useState<MetricConfig[]>([
    {
      id: "conversations",
      name: "Total Conversations",
      enabled: true,
      category: "key",
      description: "Total number of customer conversations",
      customizable: true,
      customOptions: { showPercentage: true, compareWithPrevious: true },
    },
    {
      id: "responseTime",
      name: "Average Response Time",
      enabled: true,
      category: "key",
      description: "Average time to first response",
      customizable: true,
      customOptions: { unit: "minutes", threshold: 5 },
    },
    {
      id: "resolutionRate",
      name: "Resolution Rate",
      enabled: true,
      category: "key",
      description: "Percentage of conversations resolved",
      customizable: true,
      customOptions: { target: 90 },
    },
    {
      id: "satisfaction",
      name: "Customer Satisfaction",
      enabled: true,
      category: "key",
      description: "Average customer satisfaction rating",
      customizable: true,
      customOptions: { scale: "5-star" },
    },
    {
      id: "volumeChart",
      name: "Conversation Volume Chart",
      enabled: true,
      category: "chart",
      description: "Daily conversation count over time",
      customizable: true,
      customOptions: { chartType: "bar", timeRange: "30days" },
    },
    {
      id: "categoriesChart",
      name: "Resolution Categories Chart",
      enabled: true,
      category: "chart",
      description: "Distribution of conversation topics",
      customizable: true,
      customOptions: { chartType: "pie", showLegend: true },
    },
    {
      id: "timeChart",
      name: "Response Time Trends Chart",
      enabled: true,
      category: "chart",
      description: "Average response time by day of week",
      customizable: true,
      customOptions: { chartType: "bar", groupBy: "day" },
    },
    {
      id: "satisfactionChart",
      name: "Customer Satisfaction Chart",
      enabled: true,
      category: "chart",
      description: "Rating distribution over time",
      customizable: true,
      customOptions: { chartType: "line", showAllRatings: true },
    },
    {
      id: "agents",
      name: "Top Performing Agents",
      enabled: true,
      category: "additional",
      description: "Agent performance metrics",
      customizable: true,
      customOptions: { limit: 4, sortBy: "score" },
    },
    {
      id: "issues",
      name: "Common Issues",
      enabled: true,
      category: "additional",
      description: "Most frequent customer inquiries",
      customizable: true,
      customOptions: { limit: 5, showPercentage: true },
    },
    {
      id: "chatbot",
      name: "Chatbot Performance",
      enabled: true,
      category: "additional",
      description: "AI resolution metrics",
      customizable: true,
      customOptions: { showFallbackReasons: true },
    },
    {
      id: "firstResponseTime",
      name: "First Response Time",
      enabled: false,
      category: "key",
      description: "Time to first human response",
      customizable: true,
      customOptions: { unit: "minutes", threshold: 10 },
    },
    {
      id: "ticketVolume",
      name: "Ticket Volume",
      enabled: false,
      category: "key",
      description: "Number of support tickets created",
      customizable: true,
      customOptions: { showPercentage: true },
    },
    {
      id: "backlogCount",
      name: "Backlog Count",
      enabled: false,
      category: "key",
      description: "Number of unresolved tickets",
      customizable: true,
      customOptions: { threshold: 50 },
    },
    {
      id: "agentUtilization",
      name: "Agent Utilization",
      enabled: false,
      category: "key",
      description: "Percentage of agent time spent on tickets",
      customizable: true,
      customOptions: { target: 80 },
    },
    {
      id: "slaCompliance",
      name: "SLA Compliance",
      enabled: false,
      category: "key",
      description: "Percentage of tickets meeting SLA",
      customizable: true,
      customOptions: { target: 95 },
    },
    {
      id: "costPerTicket",
      name: "Cost per Ticket",
      enabled: false,
      category: "key",
      description: "Average cost to resolve a ticket",
      customizable: true,
      customOptions: { currency: "USD" },
    },
    {
      id: "ticketSourceChart",
      name: "Ticket Source Distribution",
      enabled: false,
      category: "chart",
      description: "Tickets by source channel",
      customizable: true,
      customOptions: { chartType: "pie" },
    },
    {
      id: "ticketPriorityChart",
      name: "Ticket Priority Distribution",
      enabled: false,
      category: "chart",
      description: "Tickets by priority level",
      customizable: true,
      customOptions: { chartType: "pie" },
    },
    {
      id: "resolutionTimeByCategory",
      name: "Resolution Time by Category",
      enabled: false,
      category: "chart",
      description: "Average resolution time by issue category",
      customizable: true,
      customOptions: { chartType: "bar" },
    },
    {
      id: "agentPerformanceComparison",
      name: "Agent Performance Comparison",
      enabled: false,
      category: "chart",
      description: "Compare performance across agents",
      customizable: true,
      customOptions: { chartType: "bar", metric: "resolution_rate" },
    },
    {
      id: "ticketAging",
      name: "Ticket Aging Analysis",
      enabled: false,
      category: "chart",
      description: "Age distribution of open tickets",
      customizable: true,
      customOptions: { chartType: "bar", buckets: [1, 3, 7, 14, 30] },
    },
    {
      id: "customerEffortScore",
      name: "Customer Effort Score",
      enabled: false,
      category: "chart",
      description: "Measure of customer effort required",
      customizable: true,
      customOptions: { chartType: "gauge", scale: "1-7" },
    },
    {
      id: "knowledgeBaseUsage",
      name: "Knowledge Base Usage",
      enabled: false,
      category: "additional",
      description: "Most viewed knowledge base articles",
      customizable: true,
      customOptions: { limit: 5 },
    },
    {
      id: "customerFeedback",
      name: "Customer Feedback Analysis",
      enabled: false,
      category: "additional",
      description: "Analysis of customer comments",
      customizable: true,
      customOptions: { showSentiment: true },
    },
    {
      id: "channelDistribution",
      name: "Support Channel Distribution",
      enabled: false,
      category: "additional",
      description: "Support requests by channel",
      customizable: true,
      customOptions: { showPercentage: true },
    },
    {
      id: "teamWorkload",
      name: "Team Workload Distribution",
      enabled: false,
      category: "additional",
      description: "Ticket distribution across teams",
      customizable: true,
      customOptions: { showCapacity: true },
    },
    {
      id: "customerRetention",
      name: "Customer Retention Impact",
      enabled: false,
      category: "additional",
      description: "Support impact on retention",
      customizable: true,
      customOptions: { correlationMetric: "churn_rate" },
    },
    {
      id: "supportCost",
      name: "Support Cost Analysis",
      enabled: false,
      category: "additional",
      description: "Cost breakdown of support operations",
      customizable: true,
      customOptions: { showBreakdown: true, currency: "USD" },
    },
  ]);

  // Saved dashboard templates
  const [dashboardTemplates, setDashboardTemplates] = useState<
    DashboardTemplate[]
  >([
    {
      id: "default",
      name: "Default Dashboard",
      description: "Standard analytics view with key metrics",
      metrics: {
        conversations: true,
        responseTime: true,
        resolutionRate: true,
        satisfaction: true,
        volumeChart: true,
        categoriesChart: true,
        timeChart: true,
        satisfactionChart: true,
        agents: true,
        issues: true,
        chatbot: true,
      },
    },
    {
      id: "minimal",
      name: "Minimal View",
      description: "Simplified dashboard with essential metrics only",
      metrics: {
        conversations: true,
        responseTime: true,
        resolutionRate: true,
        satisfaction: false,
        volumeChart: true,
        categoriesChart: false,
        timeChart: false,
        satisfactionChart: true,
        agents: false,
        issues: true,
        chatbot: false,
      },
    },
    {
      id: "performance",
      name: "Performance Focus",
      description: "Dashboard focused on agent and system performance",
      metrics: {
        conversations: true,
        responseTime: true,
        resolutionRate: true,
        satisfaction: true,
        volumeChart: false,
        categoriesChart: false,
        timeChart: true,
        satisfactionChart: false,
        agents: true,
        issues: false,
        chatbot: true,
      },
    },
  ]);

  // Get active metrics based on the current template
  const getActiveMetrics = () => {
    const template =
      dashboardTemplates.find((t) => t.id === activeTemplate) ||
      dashboardTemplates[0];
    return availableMetrics.map((metric) => ({
      ...metric,
      enabled:
        template.metrics[metric.id] !== undefined
          ? template.metrics[metric.id]
          : metric.enabled,
    }));
  };

  // Toggle a metric's enabled state
  const toggleMetric = (metricId: string) => {
    setAvailableMetrics((prev) =>
      prev.map((metric) =>
        metric.id === metricId
          ? { ...metric, enabled: !metric.enabled }
          : metric,
      ),
    );
  };

  // Apply template changes
  const applyTemplate = (templateId: string) => {
    setActiveTemplate(templateId);
    const template = dashboardTemplates.find((t) => t.id === templateId);
    if (template) {
      setAvailableMetrics((prev) =>
        prev.map((metric) => ({
          ...metric,
          enabled:
            template.metrics[metric.id] !== undefined
              ? template.metrics[metric.id]
              : metric.enabled,
        })),
      );
    }
  };

  // Save current configuration as a new template
  const saveAsTemplate = () => {
    if (!newTemplateName) return;

    const metricStates: Record<string, boolean> = {};
    availableMetrics.forEach((metric) => {
      metricStates[metric.id] = metric.enabled;
    });

    const newTemplate: DashboardTemplate = {
      id: `template-${Date.now()}`,
      name: newTemplateName,
      description: newTemplateDescription || "Custom dashboard template",
      metrics: metricStates,
    };

    setDashboardTemplates((prev) => [...prev, newTemplate]);
    setActiveTemplate(newTemplate.id);
    setNewTemplateName("");
    setNewTemplateDescription("");
    setTemplateDialogOpen(false);
  };

  // Add a custom metric
  const addCustomMetric = () => {
    if (!customMetricName) return;

    const newMetric: MetricConfig = {
      id: `custom-${Date.now()}`,
      name: customMetricName,
      enabled: true,
      category: customMetricCategory,
      description: "Custom metric",
      customizable: true,
      customOptions: {},
    };

    setAvailableMetrics((prev) => [...prev, newMetric]);
    setCustomMetricName("");
  };

  // Update metric configuration
  const updateMetricConfig = (
    metricId: string,
    options: Record<string, any>,
  ) => {
    setAvailableMetrics((prev) =>
      prev.map((metric) =>
        metric.id === metricId
          ? {
              ...metric,
              customOptions: { ...metric.customOptions, ...options },
            }
          : metric,
      ),
    );
  };

  // Effect to save configuration to localStorage
  useEffect(() => {
    const activeMetrics = getActiveMetrics();
    localStorage.setItem(
      "analyticsConfig",
      JSON.stringify({
        activeTemplate,
        metrics: activeMetrics.filter((m) => m.enabled).map((m) => m.id),
      }),
    );
  }, [availableMetrics, activeTemplate]);

  // Effect to load configuration from localStorage
  useEffect(() => {
    const savedConfig = localStorage.getItem("analyticsConfig");
    if (savedConfig) {
      try {
        const config = JSON.parse(savedConfig);
        if (config.activeTemplate) {
          setActiveTemplate(config.activeTemplate);
        }
      } catch (e) {
        console.error("Error loading saved analytics configuration");
      }
    }
  }, []);

  return (
    <>
      {/* Main Customization Dialog */}
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogTrigger asChild>
          <Button variant="outline" className="flex items-center gap-2">
            <Settings className="h-4 w-4" />
            <span>Customize Dashboard</span>
          </Button>
        </DialogTrigger>
        <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <div className="flex justify-between items-center">
              <div>
                <DialogTitle>Customize Analytics Dashboard</DialogTitle>
                <DialogDescription>
                  Select which metrics and charts to display on your dashboard.
                </DialogDescription>
              </div>
              <div className="flex items-center gap-2">
                <div className="flex items-center gap-1 bg-muted/50 px-3 py-1 rounded-md">
                  <span className="text-sm text-muted-foreground">
                    Template:
                  </span>
                  <select
                    className="bg-transparent border-none text-sm font-medium focus:outline-none"
                    value={activeTemplate}
                    onChange={(e) => applyTemplate(e.target.value)}
                  >
                    {dashboardTemplates.map((template) => (
                      <option key={template.id} value={template.id}>
                        {template.name}
                      </option>
                    ))}
                  </select>
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  className="flex items-center gap-1"
                  onClick={() => setTemplateDialogOpen(true)}
                >
                  <Save className="h-3.5 w-3.5" />
                  <span>Save</span>
                </Button>
              </div>
            </div>
          </DialogHeader>

          <Tabs defaultValue="metrics" className="mt-4">
            <TabsList className="grid w-full grid-cols-3">
              <TabsTrigger value="metrics">Key Metrics</TabsTrigger>
              <TabsTrigger value="charts">Charts</TabsTrigger>
              <TabsTrigger value="additional">Additional Metrics</TabsTrigger>
            </TabsList>

            <TabsContent value="metrics" className="space-y-4 py-4">
              <div className="grid grid-cols-2 gap-4">
                {getActiveMetrics()
                  .filter((metric) => metric.category === "key")
                  .map((metric) => (
                    <div
                      key={metric.id}
                      className="border rounded-lg p-3 relative"
                    >
                      <div className="flex items-center justify-between space-x-2">
                        <div className="flex-1">
                          <Label htmlFor={metric.id} className="font-medium">
                            {metric.name}
                          </Label>
                          {metric.description && (
                            <p className="text-xs text-muted-foreground">
                              {metric.description}
                            </p>
                          )}
                        </div>
                        <Switch
                          id={metric.id}
                          checked={metric.enabled}
                          onCheckedChange={() => toggleMetric(metric.id)}
                        />
                      </div>

                      {metric.customizable && metric.enabled && (
                        <div className="mt-3 pt-3 border-t text-sm">
                          <div className="flex flex-wrap gap-2">
                            {metric.customOptions?.showPercentage !==
                              undefined && (
                              <div className="flex items-center gap-1">
                                <input
                                  type="checkbox"
                                  id={`${metric.id}-percentage`}
                                  checked={metric.customOptions.showPercentage}
                                  onChange={(e) =>
                                    updateMetricConfig(metric.id, {
                                      showPercentage: e.target.checked,
                                    })
                                  }
                                  className="h-3 w-3"
                                />
                                <label
                                  htmlFor={`${metric.id}-percentage`}
                                  className="text-xs"
                                >
                                  Show % change
                                </label>
                              </div>
                            )}

                            {metric.customOptions?.unit !== undefined && (
                              <div className="flex items-center gap-1">
                                <span className="text-xs">Unit:</span>
                                <select
                                  value={metric.customOptions.unit}
                                  onChange={(e) =>
                                    updateMetricConfig(metric.id, {
                                      unit: e.target.value,
                                    })
                                  }
                                  className="text-xs border rounded px-1 py-0.5"
                                >
                                  <option value="seconds">Seconds</option>
                                  <option value="minutes">Minutes</option>
                                  <option value="hours">Hours</option>
                                </select>
                              </div>
                            )}

                            {metric.customOptions?.target !== undefined && (
                              <div className="flex items-center gap-1">
                                <span className="text-xs">Target:</span>
                                <input
                                  type="number"
                                  value={metric.customOptions.target}
                                  onChange={(e) =>
                                    updateMetricConfig(metric.id, {
                                      target: parseInt(e.target.value),
                                    })
                                  }
                                  className="text-xs border rounded w-12 px-1 py-0.5"
                                />
                              </div>
                            )}

                            {metric.customOptions?.threshold !== undefined && (
                              <div className="flex items-center gap-1">
                                <span className="text-xs">Threshold:</span>
                                <input
                                  type="number"
                                  value={metric.customOptions.threshold}
                                  onChange={(e) =>
                                    updateMetricConfig(metric.id, {
                                      threshold: parseInt(e.target.value),
                                    })
                                  }
                                  className="text-xs border rounded w-12 px-1 py-0.5"
                                />
                              </div>
                            )}

                            {metric.customOptions?.scale !== undefined && (
                              <div className="flex items-center gap-1">
                                <span className="text-xs">Scale:</span>
                                <select
                                  value={metric.customOptions.scale}
                                  onChange={(e) =>
                                    updateMetricConfig(metric.id, {
                                      scale: e.target.value,
                                    })
                                  }
                                  className="text-xs border rounded px-1 py-0.5"
                                >
                                  <option value="5-star">5-Star</option>
                                  <option value="10-point">10-Point</option>
                                  <option value="percentage">Percentage</option>
                                </select>
                              </div>
                            )}
                          </div>
                        </div>
                      )}
                    </div>
                  ))}
              </div>

              <div className="pt-4 border-t">
                <div className="flex justify-between items-center mb-3">
                  <h3 className="text-sm font-medium">Add Custom Metric</h3>
                  <div className="flex items-center gap-2">
                    <Input
                      placeholder="Metric name"
                      value={customMetricName}
                      onChange={(e) => setCustomMetricName(e.target.value)}
                      className="h-8 text-sm"
                    />
                    <select
                      value={customMetricCategory}
                      onChange={(e) =>
                        setCustomMetricCategory(e.target.value as any)
                      }
                      className="h-8 text-sm border rounded px-2"
                    >
                      <option value="key">Key Metric</option>
                      <option value="chart">Chart</option>
                      <option value="additional">Additional</option>
                    </select>
                    <Button
                      size="sm"
                      onClick={addCustomMetric}
                      disabled={!customMetricName}
                    >
                      <Plus className="h-4 w-4 mr-1" /> Add
                    </Button>
                  </div>
                </div>

                <div className="flex flex-wrap gap-2">
                  {getActiveMetrics()
                    .filter(
                      (metric) => metric.category === "key" && !metric.enabled,
                    )
                    .map((metric) => (
                      <Badge
                        key={metric.id}
                        variant="outline"
                        className="cursor-pointer hover:bg-primary/10"
                        onClick={() => toggleMetric(metric.id)}
                      >
                        <Plus className="h-3 w-3 mr-1" />
                        {metric.name}
                      </Badge>
                    ))}
                </div>
              </div>
            </TabsContent>

            <TabsContent value="charts" className="space-y-4 py-4">
              <div className="grid grid-cols-2 gap-4">
                {getActiveMetrics()
                  .filter((metric) => metric.category === "chart")
                  .map((metric) => (
                    <div
                      key={metric.id}
                      className="border rounded-lg p-3 relative"
                    >
                      <div className="flex items-center justify-between space-x-2">
                        <div className="flex-1">
                          <Label htmlFor={metric.id} className="font-medium">
                            {metric.name}
                          </Label>
                          {metric.description && (
                            <p className="text-xs text-muted-foreground">
                              {metric.description}
                            </p>
                          )}
                        </div>
                        <Switch
                          id={metric.id}
                          checked={metric.enabled}
                          onCheckedChange={() => toggleMetric(metric.id)}
                        />
                      </div>

                      {metric.customizable && metric.enabled && (
                        <div className="mt-3 pt-3 border-t text-sm">
                          <div className="flex flex-wrap gap-2">
                            {metric.customOptions?.chartType !== undefined && (
                              <div className="flex items-center gap-1">
                                <span className="text-xs">Chart Type:</span>
                                <select
                                  value={metric.customOptions.chartType}
                                  onChange={(e) =>
                                    updateMetricConfig(metric.id, {
                                      chartType: e.target.value,
                                    })
                                  }
                                  className="text-xs border rounded px-1 py-0.5"
                                >
                                  <option value="bar">Bar</option>
                                  <option value="line">Line</option>
                                  <option value="pie">Pie</option>
                                  <option value="area">Area</option>
                                  <option value="gauge">Gauge</option>
                                </select>
                              </div>
                            )}

                            {metric.customOptions?.timeRange !== undefined && (
                              <div className="flex items-center gap-1">
                                <span className="text-xs">Time Range:</span>
                                <select
                                  value={metric.customOptions.timeRange}
                                  onChange={(e) =>
                                    updateMetricConfig(metric.id, {
                                      timeRange: e.target.value,
                                    })
                                  }
                                  className="text-xs border rounded px-1 py-0.5"
                                >
                                  <option value="7days">7 Days</option>
                                  <option value="30days">30 Days</option>
                                  <option value="90days">90 Days</option>
                                  <option value="custom">Custom</option>
                                </select>
                              </div>
                            )}

                            {metric.customOptions?.showLegend !== undefined && (
                              <div className="flex items-center gap-1">
                                <input
                                  type="checkbox"
                                  id={`${metric.id}-legend`}
                                  checked={metric.customOptions.showLegend}
                                  onChange={(e) =>
                                    updateMetricConfig(metric.id, {
                                      showLegend: e.target.checked,
                                    })
                                  }
                                  className="h-3 w-3"
                                />
                                <label
                                  htmlFor={`${metric.id}-legend`}
                                  className="text-xs"
                                >
                                  Show legend
                                </label>
                              </div>
                            )}

                            {metric.customOptions?.groupBy !== undefined && (
                              <div className="flex items-center gap-1">
                                <span className="text-xs">Group By:</span>
                                <select
                                  value={metric.customOptions.groupBy}
                                  onChange={(e) =>
                                    updateMetricConfig(metric.id, {
                                      groupBy: e.target.value,
                                    })
                                  }
                                  className="text-xs border rounded px-1 py-0.5"
                                >
                                  <option value="hour">Hour</option>
                                  <option value="day">Day</option>
                                  <option value="week">Week</option>
                                  <option value="month">Month</option>
                                </select>
                              </div>
                            )}

                            {metric.customOptions?.showAllRatings !==
                              undefined && (
                              <div className="flex items-center gap-1">
                                <input
                                  type="checkbox"
                                  id={`${metric.id}-all-ratings`}
                                  checked={metric.customOptions.showAllRatings}
                                  onChange={(e) =>
                                    updateMetricConfig(metric.id, {
                                      showAllRatings: e.target.checked,
                                    })
                                  }
                                  className="h-3 w-3"
                                />
                                <label
                                  htmlFor={`${metric.id}-all-ratings`}
                                  className="text-xs"
                                >
                                  Show all ratings
                                </label>
                              </div>
                            )}
                          </div>
                        </div>
                      )}
                    </div>
                  ))}
              </div>

              <div className="pt-4 border-t">
                <h3 className="text-sm font-medium mb-3">Available Charts</h3>
                <div className="flex flex-wrap gap-2">
                  {getActiveMetrics()
                    .filter(
                      (metric) =>
                        metric.category === "chart" && !metric.enabled,
                    )
                    .map((metric) => (
                      <Badge
                        key={metric.id}
                        variant="outline"
                        className="cursor-pointer hover:bg-primary/10"
                        onClick={() => toggleMetric(metric.id)}
                      >
                        <Plus className="h-3 w-3 mr-1" />
                        {metric.name}
                      </Badge>
                    ))}
                </div>
              </div>
            </TabsContent>

            <TabsContent value="additional" className="space-y-4 py-4">
              <div className="grid grid-cols-2 gap-4">
                {getActiveMetrics()
                  .filter((metric) => metric.category === "additional")
                  .map((metric) => (
                    <div
                      key={metric.id}
                      className="border rounded-lg p-3 relative"
                    >
                      <div className="flex items-center justify-between space-x-2">
                        <div className="flex-1">
                          <Label htmlFor={metric.id} className="font-medium">
                            {metric.name}
                          </Label>
                          {metric.description && (
                            <p className="text-xs text-muted-foreground">
                              {metric.description}
                            </p>
                          )}
                        </div>
                        <Switch
                          id={metric.id}
                          checked={metric.enabled}
                          onCheckedChange={() => toggleMetric(metric.id)}
                        />
                      </div>

                      {metric.customizable && metric.enabled && (
                        <div className="mt-3 pt-3 border-t text-sm">
                          <div className="flex flex-wrap gap-2">
                            {metric.customOptions?.limit !== undefined && (
                              <div className="flex items-center gap-1">
                                <span className="text-xs">Limit:</span>
                                <input
                                  type="number"
                                  value={metric.customOptions.limit}
                                  onChange={(e) =>
                                    updateMetricConfig(metric.id, {
                                      limit: parseInt(e.target.value),
                                    })
                                  }
                                  className="text-xs border rounded w-12 px-1 py-0.5"
                                />
                              </div>
                            )}

                            {metric.customOptions?.sortBy !== undefined && (
                              <div className="flex items-center gap-1">
                                <span className="text-xs">Sort By:</span>
                                <select
                                  value={metric.customOptions.sortBy}
                                  onChange={(e) =>
                                    updateMetricConfig(metric.id, {
                                      sortBy: e.target.value,
                                    })
                                  }
                                  className="text-xs border rounded px-1 py-0.5"
                                >
                                  <option value="score">Score</option>
                                  <option value="conversations">
                                    Conversations
                                  </option>
                                  <option value="response_time">
                                    Response Time
                                  </option>
                                </select>
                              </div>
                            )}

                            {metric.customOptions?.showPercentage !==
                              undefined && (
                              <div className="flex items-center gap-1">
                                <input
                                  type="checkbox"
                                  id={`${metric.id}-percentage`}
                                  checked={metric.customOptions.showPercentage}
                                  onChange={(e) =>
                                    updateMetricConfig(metric.id, {
                                      showPercentage: e.target.checked,
                                    })
                                  }
                                  className="h-3 w-3"
                                />
                                <label
                                  htmlFor={`${metric.id}-percentage`}
                                  className="text-xs"
                                >
                                  Show percentages
                                </label>
                              </div>
                            )}

                            {metric.customOptions?.showFallbackReasons !==
                              undefined && (
                              <div className="flex items-center gap-1">
                                <input
                                  type="checkbox"
                                  id={`${metric.id}-fallback`}
                                  checked={
                                    metric.customOptions.showFallbackReasons
                                  }
                                  onChange={(e) =>
                                    updateMetricConfig(metric.id, {
                                      showFallbackReasons: e.target.checked,
                                    })
                                  }
                                  className="h-3 w-3"
                                />
                                <label
                                  htmlFor={`${metric.id}-fallback`}
                                  className="text-xs"
                                >
                                  Show fallback reasons
                                </label>
                              </div>
                            )}
                          </div>
                        </div>
                      )}
                    </div>
                  ))}
              </div>

              <div className="pt-4 border-t">
                <h3 className="text-sm font-medium mb-3">Available Sections</h3>
                <div className="flex flex-wrap gap-2">
                  {getActiveMetrics()
                    .filter(
                      (metric) =>
                        metric.category === "additional" && !metric.enabled,
                    )
                    .map((metric) => (
                      <Badge
                        key={metric.id}
                        variant="outline"
                        className="cursor-pointer hover:bg-primary/10"
                        onClick={() => toggleMetric(metric.id)}
                      >
                        <Plus className="h-3 w-3 mr-1" />
                        {metric.name}
                      </Badge>
                    ))}
                </div>
              </div>
            </TabsContent>
          </Tabs>

          <DialogFooter className="flex justify-between items-center">
            <Button variant="outline" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <div className="flex gap-2">
              <Button
                variant="outline"
                className="flex items-center gap-2"
                onClick={() => setTemplateDialogOpen(true)}
              >
                <LayoutDashboard className="h-4 w-4" />
                <span>Save as Template</span>
              </Button>
              <Button onClick={() => setOpen(false)}>Apply Changes</Button>
            </div>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Save Template Dialog */}
      <Dialog open={templateDialogOpen} onOpenChange={setTemplateDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Save Dashboard Template</DialogTitle>
            <DialogDescription>
              Create a reusable template with your current dashboard
              configuration.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="template-name">Template Name</Label>
              <Input
                id="template-name"
                placeholder="My Custom Dashboard"
                value={newTemplateName}
                onChange={(e) => setNewTemplateName(e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="template-description">
                Description (Optional)
              </Label>
              <Textarea
                id="template-description"
                placeholder="Describe what this template is optimized for..."
                value={newTemplateDescription}
                onChange={(e) => setNewTemplateDescription(e.target.value)}
                rows={3}
              />
            </div>
          </div>

          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setTemplateDialogOpen(false)}
            >
              Cancel
            </Button>
            <Button onClick={saveAsTemplate} disabled={!newTemplateName}>
              Save Template
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="outline" size="icon">
            <Settings className="h-4 w-4" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-56">
          <DropdownMenuLabel className="flex items-center justify-between">
            <span>Quick Customize</span>
            <Badge variant="outline" className="text-xs font-normal">
              {activeTemplate === "default"
                ? "Default"
                : activeTemplate === "minimal"
                  ? "Minimal"
                  : activeTemplate === "performance"
                    ? "Performance"
                    : "Custom"}
            </Badge>
          </DropdownMenuLabel>
          <DropdownMenuSeparator />

          {/* Key Metrics */}
          {getActiveMetrics()
            .filter(
              (metric) =>
                metric.category === "key" &&
                [
                  "conversations",
                  "responseTime",
                  "resolutionRate",
                  "satisfaction",
                ].includes(metric.id),
            )
            .map((metric) => (
              <DropdownMenuCheckboxItem
                key={metric.id}
                checked={metric.enabled}
                onCheckedChange={() => toggleMetric(metric.id)}
              >
                {metric.name}
              </DropdownMenuCheckboxItem>
            ))}

          <DropdownMenuSeparator />
          <DropdownMenuLabel className="text-xs">Charts</DropdownMenuLabel>

          {/* Charts */}
          {getActiveMetrics()
            .filter(
              (metric) =>
                metric.category === "chart" &&
                ["volumeChart", "categoriesChart"].includes(metric.id),
            )
            .map((metric) => (
              <DropdownMenuCheckboxItem
                key={metric.id}
                checked={metric.enabled}
                onCheckedChange={() => toggleMetric(metric.id)}
              >
                {metric.name.replace(" Chart", "")}
              </DropdownMenuCheckboxItem>
            ))}

          <DropdownMenuSeparator />
          <DropdownMenuLabel className="text-xs">Templates</DropdownMenuLabel>

          {/* Templates */}
          {dashboardTemplates.map((template) => (
            <DropdownMenuCheckboxItem
              key={template.id}
              checked={activeTemplate === template.id}
              onCheckedChange={() =>
                template.id !== activeTemplate && applyTemplate(template.id)
              }
            >
              {template.name}
            </DropdownMenuCheckboxItem>
          ))}

          <DropdownMenuSeparator />
          <DropdownMenuLabel className="text-xs flex items-center justify-between">
            <span>Advanced Options</span>
            <Button
              variant="ghost"
              size="sm"
              className="h-6 px-2"
              onClick={() => setOpen(true)}
            >
              Open
            </Button>
          </DropdownMenuLabel>
        </DropdownMenuContent>
      </DropdownMenu>
    </>
  );
}
