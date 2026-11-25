import type { TextFieldServerProps } from "payload";
import { getStorybookRuntimeConfig } from "@/lib/storybook/config";
import { ShowcaseSelect } from "./ShowcaseSelect";

export default async function ShowcaseOptionField({
  path,
  req,
}: TextFieldServerProps) {
  const config = await getStorybookRuntimeConfig();
  const locale = req.i18n.language;
  const labelLocale = locale === "uk" ? "uk" : "ru";
  const isStyle = path === "artStyle";
  const options = isStyle
    ? config.styles.map(({ slug, title }) => ({
        value: slug,
        label: title[labelLocale],
      }))
    : config.layouts.map(({ code, label }) => ({
        value: code,
        label: label[labelLocale],
      }));
  const label = locale === "en"
    ? (isStyle ? "Art Style" : "Layout Mode")
    : (isStyle ? "Стиль сказки" : "Режим вёрстки");

  return <ShowcaseSelect path={path} label={label} options={options} />;
}
