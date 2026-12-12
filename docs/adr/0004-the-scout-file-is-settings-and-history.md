# One Markdown file holds the settings and the history

The owner asked for the filters and sources to be saved in the project in a `.md` file. We use one file, `stack-scout.md`, in the project root: a filters table and a sources table that people can edit and the script reads back, followed by one section per search with its table and decision. A separate JSON settings file would be easier to parse, but it would split what people read from what the tool obeys. Only the two tables are parsed; anything else a person writes in the file is kept.
