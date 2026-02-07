import { List, Icon, ActionPanel, Action, Image } from "@raycast/api";
import { useCachedPromise } from "@raycast/utils";
import { createOpenpanelClient } from "./lib/create-openpanel-client";
import type { Project } from "./lib/openpanel-sdk";
import ProjectView from "./project-view";

function getProjectIcon(project: Project): Image.ImageLike {
  // If project has an image, use it
  if (project.image) {
    return project.image;
  }

  // Otherwise, use Openpanel's favicon API endpoint (same as dashboard)
  if (project.domain) {
    try {
      // Ensure domain has protocol
      let domainUrl = project.domain;
      if (!domainUrl.startsWith("http://") && !domainUrl.startsWith("https://")) {
        domainUrl = `https://${domainUrl}`;
      }
      // Use Openpanel's favicon API endpoint
      const encodedUrl = encodeURIComponent(domainUrl);
      return `https://api.openpanel.dev/misc/favicon?url=${encodedUrl}`;
    } catch {
      // If domain parsing fails, fall back to icon
    }
  }

  // Fallback to icon
  return Icon.Folder;
}

export default function Command() {
  const { isLoading, data, error, revalidate } = useCachedPromise(
    async () => {
      const client = createOpenpanelClient();
      return client.getProjects();
    },
    [],
    {
      onError: (error) => {
        console.error("Failed to load projects:", error);
      },
    }
  );

  const projects = data ?? [];

  return (
    <List
      isLoading={isLoading}
      searchBarPlaceholder="Search projects..."
      navigationTitle="Openpanel Projects"
    >
      {error && (
        <List.EmptyView
          icon={Icon.ExclamationMark}
          title="Failed to load projects"
          description={error.message}
          actions={
            <ActionPanel>
              <Action title="Retry" onAction={() => revalidate()} />
            </ActionPanel>
          }
        />
      )}
      {!error && !isLoading && projects.length === 0 && (
        <List.EmptyView
          icon={Icon.Folder}
          title="No projects found"
          description="You don't have any projects yet."
        />
      )}
      {projects.map((project: Project) => (
        <List.Item
          key={project.id}
          icon={getProjectIcon(project)}
          title={project.name}
          subtitle={project.domain || "No domain"}
          accessories={[
            {
              text: `${project.eventsCount.toLocaleString()} events`,
              icon: Icon.BarChart,
            },
          ]}
          actions={
            <ActionPanel>
              <Action.Push
                title="View Project"
                target={<ProjectView project={project} />}
              />
              <Action.OpenInBrowser
                url={`https://dashboard.openpanel.dev/${project.organizationId}/${project.id}`}
                title="Open in Dashboard"
              />
              <Action.CopyToClipboard
                title="Copy Project ID"
                content={project.id}
              />
              <Action.CopyToClipboard
                title="Copy Project Name"
                content={project.name}
              />
            </ActionPanel>
          }
        />
      ))}
    </List>
  );
}
