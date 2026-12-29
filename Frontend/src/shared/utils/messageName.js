/** How a message looks for one person, for the admin's previews. The server does the same (broadcast.service withName and deliver). */
export const withSampleName = ({ title = '', body = '', greet }, name = 'Mr Ankit') => {
  const text = greet && body.trim() && !`${title}${body}`.includes('{name}') ? `Namaste {name},\n${body}` : body
  return { title: title.replaceAll('{name}', name), body: text.replaceAll('{name}', name) }
}

/** The switch that every message form shows. */
export const greetField = { name: 'greet', label: "Person's name", type: 'checkbox', checkboxLabel: "Show each person's own name (Namaste Mr Ankit,)", defaultValue: true, full: true, help: 'Or write {name} in the title or the message, exactly where the name should come' }
