import { List, Icon, ActionPanel, Action, Detail, Image } from "@raycast/api";
import { useCachedPromise } from "@raycast/utils";
import { createOpenpanelClient } from "./lib/create-openpanel-client";
import type { Project, CountryData, RegionData, CityData, PageData } from "./lib/openpanel-sdk";
import { useState } from "react";
import { getCountryFlag, getCountryName } from "./utils/country-flags";
import { useTimeRangeStore } from "./store/time-range-store";

const timeRangeOptions = [
  { value: "30min", title: "Last 30 min" },
  { value: "lastHour", title: "Last hour" },
  { value: "today", title: "Today" },
  { value: "yesterday", title: "Yesterday" },
  { value: "7d", title: "Last 7 days" },
  { value: "30d", title: "Last 30 days" },
  { value: "6m", title: "Last 6 months" },
  { value: "12m", title: "Last 12 months" },
  { value: "monthToDate", title: "Month to Date" },
  { value: "lastMonth", title: "Last Month" },
  { value: "yearToDate", title: "Year to Date" },
  { value: "lastYear", title: "Last year" },
];

type ProjectSection = {
  id: string;
  title: string;
  subtitle: string;
  icon: Icon;
};

interface ProjectViewProps {
  project: Project;
}

function OverviewSection({ project }: { project: Project }) {
  const { data: metrics, isLoading } = useCachedPromise(
    async (projectId: string) => {
      const client = createOpenpanelClient();
      return client.getMetrics(projectId, "7d");
    },
    [project.id]
  );

  const { data: live } = useCachedPromise(
    async (projectId: string) => {
      const client = createOpenpanelClient();
      return client.getLiveVisitors(projectId);
    },
    [project.id]
  );

  if (isLoading) {
    return <Detail markdown="Loading overview..." />;
  }

  if (!metrics) {
    return <Detail markdown="Unable to load metrics. Make sure your client has read access." />;
  }

  const formatDuration = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}m ${secs}s`;
  };

  const markdown = `# ${project.name} Overview

## Key Metrics (Last 7 days)

| Metric | Value |
|--------|-------|
| **Unique Visitors** | ${metrics.metrics.unique_visitors.toLocaleString()} |
| **Sessions** | ${metrics.metrics.total_sessions.toLocaleString()} |
| **Pageviews** | ${metrics.metrics.total_screen_views.toLocaleString()} |
| **Pages per Session** | ${metrics.metrics.views_per_session.toFixed(1)} |
| **Bounce Rate** | ${metrics.metrics.bounce_rate.toFixed(1)}% |
| **Avg Session Duration** | ${formatDuration(metrics.metrics.avg_session_duration)} |
${live ? `| **Live Visitors** | ${live.visitors} |` : ""}

## Project Info

- **ID:** \`${project.id}\`
- **Domain:** ${project.domain || "Not set"}
- **Total Events:** ${project.eventsCount.toLocaleString()}
- **Organization:** ${project.organizationId}
`;

  return (
    <Detail
      markdown={markdown}
      actions={
        <ActionPanel>
          <Action.OpenInBrowser
            url={`https://dashboard.openpanel.dev/${project.organizationId}/${project.id}`}
            title="Open in Dashboard"
          />
          <Action.CopyToClipboard
            title="Copy Project ID"
            content={project.id}
          />
        </ActionPanel>
      }
    />
  );
}

function RegionsView({ project, countryName, countryCode }: { project: Project; countryName: string; countryCode: string }) {
  const displayCountryName = getCountryName(countryName);
  const { selectedRange, setSelectedRange } = useTimeRangeStore();

  const { data: regions, isLoading } = useCachedPromise(
    async (projectId: string, range: string) => {
      const client = createOpenpanelClient();
      return client.getRegions(projectId, range, 50);
    },
    [project.id, selectedRange]
  );

  const flag = getCountryFlag(countryCode);

  // Filter data by country prefix
  const countryNameFromCode = getCountryName(countryCode);
  const normalize = (str: string) => str.toLowerCase().trim();

  const filteredData = regions?.filter((item) => {
    const prefix = item.prefix;
    if (!prefix) {
      return false;
    }

    const normalizedPrefix = normalize(prefix);
    const normalizedCountryName = normalize(countryName);
    const normalizedCountryCode = normalize(countryCode);
    const normalizedCountryNameFromCode = normalize(countryNameFromCode);

    return (
      normalizedPrefix === normalizedCountryName ||
      normalizedPrefix === normalizedCountryCode ||
      normalizedPrefix === normalizedCountryNameFromCode ||
      normalizedPrefix.startsWith(normalizedCountryName) ||
      normalizedCountryName.startsWith(normalizedPrefix)
    );
  }) || [];

  return (
    <List
      isLoading={isLoading}
      navigationTitle={`${displayCountryName} - Regions`}
      searchBarPlaceholder="Search regions..."
      searchBarAccessory={
        <List.Dropdown
          tooltip="Time window"
          value={selectedRange}
          onChange={(value) => setSelectedRange(value as typeof selectedRange)}
          storeValue={false}
        >
          {timeRangeOptions.map((option) => (
            <List.Dropdown.Item key={option.value} title={option.title} value={option.value} />
          ))}
        </List.Dropdown>
      }
    >
      {!isLoading && filteredData.length === 0 && (
        <List.EmptyView
          icon={Icon.Map}
          title="No regions data"
          description={`No regions data available for ${displayCountryName} in the selected time range.`}
        />
      )}
      {filteredData.length > 0 && (
        <List.Section title="Regions">
          {filteredData.map((item) => {
            const name = item.name || "Unknown";
            const sessions = item.sessions || 0;
            const views = item.views || sessions;
            const displayName = item.prefix ? `${item.prefix} > ${name}` : name;

            return (
              <List.Item
                key={name}
                icon={flag}
                title={displayName}
                accessories={[
                  {
                    text: `${views.toLocaleString()}`,
                    icon: Icon.Eye,
                    tooltip: "Views",
                  },
                  {
                    text: `${sessions.toLocaleString()}`,
                    tooltip: "Sessions",
                  },
                ]}
                actions={
                  <ActionPanel>
                    <Action.OpenInBrowser
                      url={`https://dashboard.openpanel.dev/${project.organizationId}/${project.id}`}
                      title="Open in Dashboard"
                    />
                    <Action.CopyToClipboard
                      title="Copy Region Name"
                      content={displayName}
                    />
                  </ActionPanel>
                }
              />
            );
          })}
        </List.Section>
      )}
    </List>
  );
}

function CitiesView({ project, countryName, countryCode }: { project: Project; countryName: string; countryCode: string }) {
  const displayCountryName = getCountryName(countryName);
  const { selectedRange, setSelectedRange } = useTimeRangeStore();

  const { data: cities, isLoading } = useCachedPromise(
    async (projectId: string, range: string) => {
      const client = createOpenpanelClient();
      return client.getCities(projectId, range, 50);
    },
    [project.id, selectedRange]
  );

  const flag = getCountryFlag(countryCode);

  // Filter data by country prefix
  const countryNameFromCode = getCountryName(countryCode);
  const normalize = (str: string) => str.toLowerCase().trim();

  const filteredData = cities?.filter((item) => {
    const prefix = item.prefix;
    if (!prefix) {
      return false;
    }

    const normalizedPrefix = normalize(prefix);
    const normalizedCountryName = normalize(countryName);
    const normalizedCountryCode = normalize(countryCode);
    const normalizedCountryNameFromCode = normalize(countryNameFromCode);

    return (
      normalizedPrefix === normalizedCountryName ||
      normalizedPrefix === normalizedCountryCode ||
      normalizedPrefix === normalizedCountryNameFromCode ||
      normalizedPrefix.startsWith(normalizedCountryName) ||
      normalizedCountryName.startsWith(normalizedPrefix)
    );
  }) || [];

  return (
    <List
      isLoading={isLoading}
      navigationTitle={`${displayCountryName} - Cities`}
      searchBarPlaceholder="Search cities..."
      searchBarAccessory={
        <List.Dropdown
          tooltip="Time window"
          value={selectedRange}
          onChange={(value) => setSelectedRange(value as typeof selectedRange)}
          storeValue={false}
        >
          {timeRangeOptions.map((option) => (
            <List.Dropdown.Item key={option.value} title={option.title} value={option.value} />
          ))}
        </List.Dropdown>
      }
    >
      {!isLoading && filteredData.length === 0 && (
        <List.EmptyView
          icon={Icon.Building}
          title="No cities data"
          description={`No cities data available for ${displayCountryName} in the selected time range.`}
        />
      )}
      {filteredData.length > 0 && (
        <List.Section title="Cities">
          {filteredData.map((item) => {
            const name = item.name || "Unknown";
            const sessions = item.sessions || 0;
            const views = item.views || sessions;
            const displayName = item.prefix ? `${item.prefix} > ${name}` : name;

            return (
              <List.Item
                key={name}
                icon={flag}
                title={displayName}
                accessories={[
                  {
                    text: `${views.toLocaleString()}`,
                    icon: Icon.Eye,
                    tooltip: "Views",
                  },
                  {
                    text: `${sessions.toLocaleString()}`,
                    tooltip: "Sessions",
                  },
                ]}
                actions={
                  <ActionPanel>
                    <Action.OpenInBrowser
                      url={`https://dashboard.openpanel.dev/${project.organizationId}/${project.id}`}
                      title="Open in Dashboard"
                    />
                    <Action.CopyToClipboard
                      title="Copy City Name"
                      content={displayName}
                    />
                  </ActionPanel>
                }
              />
            );
          })}
        </List.Section>
      )}
    </List>
  );
}

function CountryDetailView({ project, countryName, countryCode }: { project: Project; countryName: string; countryCode: string }) {
  // Get the display name for the country
  const displayCountryName = getCountryName(countryName);
  const flag = getCountryFlag(countryCode);

  return (
    <List
      navigationTitle={displayCountryName}
      searchBarPlaceholder="Select a view..."
    >
      <List.Section title="Geographic Data">
        <List.Item
          title="Regions"
          subtitle="View regions for this country"
          icon={Icon.Map}
          actions={
            <ActionPanel>
              <Action.Push
                title="View Regions"
                target={<RegionsView project={project} countryName={countryName} countryCode={countryCode} />}
              />
            </ActionPanel>
          }
        />
        <List.Item
          title="Cities"
          subtitle="View cities for this country"
          icon={Icon.Building}
          actions={
            <ActionPanel>
              <Action.Push
                title="View Cities"
                target={<CitiesView project={project} countryName={countryName} countryCode={countryCode} />}
              />
            </ActionPanel>
          }
        />
      </List.Section>
    </List>
  );
}

function PagesSection({ project }: { project: Project }) {
  const { selectedRange, setSelectedRange } = useTimeRangeStore();
  const [searchText, setSearchText] = useState<string>("");

  const { data: pages, isLoading } = useCachedPromise(
    async (projectId: string, range: string, search?: string) => {
      const client = createOpenpanelClient();
      return client.getPages(projectId, range, 100, search);
    },
    [project.id, selectedRange, searchText || undefined]
  );

  const formatDuration = (minutes: number) => {
    if (minutes < 1) {
      const seconds = Math.round(minutes * 60);
      return `${seconds}s`;
    }
    return `${Math.round(minutes)}m`;
  };

  const getPageIcon = (page: PageData): Image.ImageLike => {
    // Try to get favicon from origin
    if (page.origin) {
      try {
        const originUrl = page.origin.startsWith("http") ? page.origin : `https://${page.origin}`;
        const encodedUrl = encodeURIComponent(originUrl);
        return `https://api.openpanel.dev/misc/favicon?url=${encodedUrl}`;
      } catch {
        // If origin parsing fails, fall back to icon
      }
    }
    return Icon.Document;
  };

  return (
    <List
      isLoading={isLoading}
      navigationTitle={`${project.name} - Pages`}
      searchBarPlaceholder="Search pages by path..."
      searchBarAccessory={
        <List.Dropdown
          tooltip="Time window"
          value={selectedRange}
          onChange={(value) => setSelectedRange(value as typeof selectedRange)}
          storeValue={false}
        >
          {timeRangeOptions.map((option) => (
            <List.Dropdown.Item key={option.value} title={option.title} value={option.value} />
          ))}
        </List.Dropdown>
      }
      onSearchTextChange={setSearchText}
      filtering={false}
    >
      {!isLoading && (!pages || pages.length === 0) && (
        <List.EmptyView
          icon={Icon.Document}
          title="No pages found"
          description={
            searchText
              ? `No pages found matching "${searchText}" in the selected time range.`
              : "No pages data available for the selected time range."
          }
          actions={
            <ActionPanel>
              <Action.OpenInBrowser
                url={`https://dashboard.openpanel.dev/${project.organizationId}/${project.id}/pages`}
                title="Open in Dashboard"
              />
            </ActionPanel>
          }
        />
      )}
      {pages?.map((page) => {
        const fullPath = page.path || "/";
        // Dashboard uses page.title directly - if it's empty string, it shows empty
        // We'll use title if it exists and has content, otherwise show path
        const pageTitle = page.title?.trim() || fullPath;
        const bounceRate = page.bounce_rate ?? 0;
        const duration = page.avg_duration ?? 0;

        return (
          <List.Item
            key={`${page.origin}${page.path}`}
            icon={getPageIcon(page)}
            title={pageTitle}
            accessories={[
              {
                text: formatDuration(duration),
                tooltip: "Avg. Duration",
              },
              {
                text: `${bounceRate.toFixed(1)}%`,
                tooltip: "Bounce Rate",
              },
              {
                text: `${page.sessions.toLocaleString()}`,
                icon: Icon.Eye,
                tooltip: "Sessions",
              },
            ]}
            actions={
              <ActionPanel>
                <Action.OpenInBrowser
                  url={`https://dashboard.openpanel.dev/${project.organizationId}/${project.id}/pages`}
                  title="Open in Dashboard"
                />
                <Action.CopyToClipboard
                  title="Copy Page Path"
                  content={fullPath}
                />
                <Action.CopyToClipboard
                  title="Copy Page Title"
                  content={pageTitle}
                />
              </ActionPanel>
            }
          />
        );
      })}
    </List>
  );
}

function CountriesSection({ project }: { project: Project }) {
  const { selectedRange, setSelectedRange } = useTimeRangeStore();

  const { data: countries, isLoading } = useCachedPromise(
    async (projectId: string, range: string) => {
      const client = createOpenpanelClient();
      return client.getCountries(projectId, range, 50);
    },
    [project.id, selectedRange]
  );

  return (
    <List
      isLoading={isLoading}
      navigationTitle={`${project.name} - Countries`}
      searchBarPlaceholder="Search countries..."
      searchBarAccessory={
        <List.Dropdown
          tooltip="Time window"
          value={selectedRange}
          onChange={(value) => setSelectedRange(value as typeof selectedRange)}
          storeValue={false}
        >
          {timeRangeOptions.map((option) => (
            <List.Dropdown.Item key={option.value} title={option.title} value={option.value} />
          ))}
        </List.Dropdown>
      }
    >
      {!isLoading && (!countries || countries.length === 0) && (
        <List.EmptyView
          icon={Icon.Globe}
          title="No country data"
          description={`No country data available for the selected time range.`}
          actions={
            <ActionPanel>
              <Action.OpenInBrowser
                url={`https://dashboard.openpanel.dev/${project.organizationId}/${project.id}`}
                title="Open in Dashboard"
              />
            </ActionPanel>
          }
        />
      )}
      {countries?.map((country) => {
        const rawName = country.name || "Unknown";
        const name = getCountryName(rawName); // Convert code to name if needed
        const sessions = country.sessions || 0;
        const views = country.views || sessions; // Use views if available, fallback to sessions
        const flag = getCountryFlag(rawName);

        return (
          <List.Item
            key={name}
            icon={flag}
            title={name}
            accessories={[
              {
                text: `${views.toLocaleString()}`,
                icon: Icon.Eye,
                tooltip: "Views",
              },
            ]}
            actions={
              <ActionPanel>
                <Action.Push
                  title="View Details"
                  target={<CountryDetailView project={project} countryName={rawName} countryCode={rawName} />}
                />
                <Action.OpenInBrowser
                  url={`https://dashboard.openpanel.dev/${project.organizationId}/${project.id}`}
                  title="Open in Dashboard"
                />
                <Action.CopyToClipboard
                  title="Copy Country Name"
                  content={name}
                />
              </ActionPanel>
            }
          />
        );
      })}
    </List>
  );
}

export default function ProjectView({ project }: ProjectViewProps) {
  const [selectedSection, setSelectedSection] = useState<string | null>(null);

  const sections: ProjectSection[] = [
    {
      id: "overview",
      title: "Overview",
      subtitle: "Key metrics and project summary",
      icon: Icon.Eye,
    },
    {
      id: "countries",
      title: "Countries",
      subtitle: "Geographic visitor distribution",
      icon: Icon.Globe,
    },
    {
      id: "pages",
      title: "Pages",
      subtitle: "Page analytics and performance",
      icon: Icon.Document,
    },
  ];

  if (selectedSection === "overview") {
    return <OverviewSection project={project} />;
  }

  if (selectedSection === "countries") {
    return <CountriesSection project={project} />;
  }

  if (selectedSection === "pages") {
    return <PagesSection project={project} />;
  }

  return (
    <List
      navigationTitle={project.name}
      searchBarPlaceholder="Search sections..."
    >
      {sections.map((section) => (
        <List.Item
          key={section.id}
          title={section.title}
          subtitle={section.subtitle}
          icon={section.icon}
          actions={
            <ActionPanel>
              <Action.Push
                title="View Section"
                target={
                  section.id === "overview" ? (
                    <OverviewSection project={project} />
                  ) : section.id === "countries" ? (
                    <CountriesSection project={project} />
                  ) : section.id === "pages" ? (
                    <PagesSection project={project} />
                  ) : (
                    <List>
                      <List.Item title="Coming soon..." />
                    </List>
                  )
                }
              />
              <Action.OpenInBrowser
                url={`https://dashboard.openpanel.dev/${project.organizationId}/${project.id}`}
                title="Open in Dashboard"
              />
              <Action.CopyToClipboard
                title="Copy Project ID"
                content={project.id}
              />
            </ActionPanel>
          }
        />
      ))}
    </List>
  );
}
