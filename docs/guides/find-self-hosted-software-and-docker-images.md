---
title: Find self-hosted software and Docker images
description: Ask Stack Scout for whole applications, open-source alternatives to products, and images to run beside your project.
sidebar_position: 2
---

# Find self-hosted software and Docker images

Use this when you need a whole application, not a library: an analytics server, an S3-compatible store for development, an open-source alternative to a paid product.

## Ask

```text
Find me an open source alternative to Google Analytics that we can self host.
```

```text
We need S3-compatible storage for local development.
```

The agent picks the kinds that match the request:

| Kind | Use it for | Sources |
|---|---|---|
| `repo` | Whole applications, self-hosted services, starter kits | GitHub, awesome lists, awesome-selfhosted, OpenAlternative, Best of JS |
| `image` | Something that runs beside the project in Docker | Docker Hub |

For an alternative to a product, the agent usually searches both, for example:

```bash
node <skill>/scripts/scout.mjs search --need "Self-hosted web analytics instead of Google Analytics" --query "google analytics" --query "web analytics" --query "privacy analytics" --kinds repo,image
```

## Read the result

- Popularity for repositories is GitHub stars. For images it is Docker Hub pulls. The two are never compared directly; see [How ranking works](../concepts/how-ranking-works.md).
- "Known issues" shows `not checked` for repositories and images. No free vulnerability database covers them.
- Images marked `official` or `verified publisher` get reputation points.
- Docker Hub often has no licence data, so many images show `licence unknown`. Check the project page before you pick one.

## Install

The install command is `git clone` for a repository and `docker pull` for an image. Both run code with your permissions. Read [Install a recommendation safely](install-a-recommendation-safely.md) before you run them.
