/** Reading: the pages, plus the `modal` slot where "Añadir libro" opens over the library. */
export default function ReadingLayout({ children, modal }: LayoutProps<"/apps/reading">) {
  return (
    <>
      {children}
      {modal}
    </>
  );
}
