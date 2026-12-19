# Project Instructions

## Экономия лимитов

- Использовать точечный поиск по коду и читать только нужные участки файлов. Избегать повторного чтения уже изученных файлов.
- Все проверки и тестирование выполняет Сергей. Codex не открывает браузер, включая встроенный, не запускает автоматические тесты, не эмулирует браузер, не делает скриншоты и не устанавливает инструменты для проверок. Если нужен визуальный результат, попросить Сергея посмотреть страницу или прислать скриншот.
- При непонятной ошибке избегать многократного перебора команд наугад.
- Отвечать кратко, без подробного пересказа выполненных действий.

## Этапы работы и промежуточные результаты

- Большую задачу начинать с краткого плана по этапам. Выполнять по одному этапу. При делегировании поручать только текущий этап. После каждого этапа кратко сообщать, что сделано, и ждать команды Сергея на продолжение.
- Если накопилось много замечаний, приостановить работу даже внутри этапа. Сначала показать небольшую группу самых критичных проблем, затем по команде Сергея выдавать остальные частями в порядке убывания серьёзности и приоритета. Отмечать, если этап ещё не завершён.

## Навыки проекта

- Загружать только нужные навыки из `.agents/skills/<имя>/SKILL.md`. Их можно использовать непосредственно, без запуска агентов.
- Разработка и исправление ошибок — `gorcomfort-principles`. При изменении обработки заявок, внешних данных, прав доступа или публикации дополнительно применять `gorcomfort-security`.
- Статическое ревью исходников — `gorcomfort-code-review`. Оно не включает выполнение кода и тестирование.
- Подготовка текстов сайта — `gorcomfort-content` в дополнение к глобальной редактуре. Поисковая оптимизация — `gorcomfort-seo`. Коммерческое предложение и путь клиента — `gorcomfort-marketing`. Не расширять простую правку до аудита.

## Агенты

- Запускать только по явной просьбе Сергея о делегировании. Выбирать reviewer для независимого ревью, editor для текстов, маркетинга и SEO. Передавать границы задачи и нужные материалы. Не запускать других агентов из подзадачи.

## Известные замечания

- Перед каждым ревью ревьюер читает `KNOWN_ISSUES.md` в корне проекта. При делегировании указывать этот файл в задании. Сопоставлять замечания по причине и сценарию, а не только по строке кода.
- Ревьюер не повторяет известные замечания в отчёте. Если изменились последствия или приоритет, он сообщает только об изменении со ссылкой на номер записи. По прямой просьбе Сергея перепроверяет указанные замечания.
- Список ведёт основной агент. При изменении известного замечания обновлять существующую запись без создания дубликата.
- Когда Сергей решает отложить исправление, добавить замечание в раздел «Отложено» или перенести туда существующую запись с сохранением номера. Удалять запись только после исправления и подтверждения Сергея.

## Границы задачи

- Выполнять только поставленную задачу. Дополнительные улучшения сначала предлагать. Избегать сопутствующего рефакторинга за пределами задачи.
- При существенной неоднозначности уточнять решение у Сергея.
- Сохранять существующий дизайн и поведение сайта, если задача касается внутреннего устройства кода.
- Бережно относиться к незакоммиченным изменениям. Отменять или перезаписывать изменения пользователя только по его прямой просьбе.

## Запоминание договорённостей

- Когда Сергей исправляет ошибку в подходе к работе, определить, может ли она повториться.
- Порядок работы сохранять в `AGENTS.md`, методику в соответствующем навыке, настройки роли в её TOML. Каждое правило хранить в одном месте. При изменении договорённости обновлять действующее правило, чтобы исключить противоречия.
- Сообщать Сергею о сохранённых правилах.

## Notion Task Workflow

These instructions describe how Codex should work with the Gorcomfort.ru Notion task board in this chat.

### Board

- Use the Notion board "Gorcomfort.ru Task List" when the user explicitly asks to work with Notion tasks.
- The task status property is `Status`.
- The relevant statuses are:
  - `Backlog`
  - `Doing`
  - `Testing`
  - the Done status, named `Done` with the celebration emoji in Notion

### When To Start Work

- Do not start implementing tasks just because the board is available.
- Start working on Notion tasks only after an explicit user command, for example: "work on tasks from Doing".
- If the user only updates the process, asks a question, or gives future instructions, acknowledge the instruction and do not begin implementation.

### Picking Tasks

- Work only on tasks in `Doing`.
- Ignore `Backlog`, `Testing`, and the Done status unless the user explicitly asks otherwise.
- Process `Doing` tasks one by one.
- Prefer the visible top-to-bottom order from the board when it is available.
- If board order is not available through the connector, use the numeric prefix at the beginning of the task title: lower number first.
- Before implementing a task, fetch and read the task card content. The title is not enough; the description inside the card defines the work.
- If the connector cannot reliably list `Doing` tasks, ask the user for the current `Doing` task links or titles instead of guessing.

### Completing Tasks

- After implementing a task, update its `Status` to `Testing`.
- When moving a task to `Testing`, add a short testing note inside the card: briefly describe what the user should pay attention to while testing.
- Keep the testing note concise. Do not write a detailed report unless the user asks for one.
- Do not move tasks from `Testing` to the Done status; the user handles that.
- Do not move tasks from `Backlog` to `Doing`; the user handles that.
- In the final response, briefly summarize what was done, identify the Notion card moved to `Testing`, and mention the short testing note.

### Adding Tasks

- Add new tasks only when the user explicitly asks.
- New tasks should be created in `Backlog` unless the user specifies another status.
- Each task must have:
  - A clear title in the `Name` property.
  - A useful description inside the card explaining what should be changed, where relevant, and any acceptance criteria or context.
- Keep task descriptions practical and implementation-oriented.

