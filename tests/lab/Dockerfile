# One image per agent: docker build --build-arg AGENT=claude tests/lab
FROM node:24-bookworm
RUN apt-get update -qq && apt-get install -y -qq --no-install-recommends python3 ripgrep xz-utils >/dev/null && rm -rf /var/lib/apt/lists/*
ENV PATH=/root/.local/bin:/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin NO_COLOR=1 TERM=xterm GIT_TERMINAL_PROMPT=0
WORKDIR /lab
COPY agents.mjs install.mjs ./
ARG AGENT
RUN node install.mjs "$AGENT"
COPY . .
CMD ["node", "inside.mjs"]
