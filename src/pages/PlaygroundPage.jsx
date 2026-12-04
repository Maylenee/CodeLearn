import { useSearchParams, useNavigate } from "react-router-dom";
import Playground, { buildDoc } from "../components/Playground.jsx";

export default function PlaygroundPage() {
  const [params] = useSearchParams();
  const navigate = useNavigate();

  // Payload disimpan di sessionStorage agar tetap ada walau eo:dev melakukan
  // full reload saat pindah route (history state hilang pada full reload).
  const id = params.get("p");
  const from = params.get("from");
  let payload = {};
  try {
    payload = id ? JSON.parse(sessionStorage.getItem(id) || "{}") : {};
  } catch {
    payload = {};
  }

  const code = payload.code || "";
  const lang = (payload.lang || "html").toLowerCase();

  // Deteksi apakah kode sudah berisi markup HTML (mis. contoh CSS/JS yang
  // disertai elemen pendamping). Kalau iya, selalu render sebagai HTML utuh
  // supaya tidak dibungkus dua kali (nested <style>/<script> yang rusak).
  const looksHtml = /<!DOCTYPE|<html|<head|<body|<style|<script/i.test(code);

  let initialLanguage = lang;
  let initialCode = code;
  let initialDoc = null;
  if (!looksHtml && lang === "css") {
    // CSS mentah -> kirim apa adanya, backend yang membungkus jadi dokumen.
    initialLanguage = "css";
    initialCode = code;
    // Preview instan: bungkus CSS jadi dokumen lengkap di iframe.
    initialDoc = code.trim() ? buildDoc({ css: code }) : null;
  } else if (!looksHtml && (lang === "js" || lang === "javascript")) {
    // JS mentah -> kirim apa adanya, backend menjalankannya di browser.
    initialLanguage = "js";
    initialCode = code;
    initialDoc = code.trim() ? buildDoc({ js: code }) : null;
  } else {
    // HTML atau campuran (html+css+js) -> gabungkan jadi satu dokumen utuh.
    const html = lang === "html" ? code : "";
    const css = lang === "css" ? code : "";
    const js = lang === "js" || lang === "javascript" ? code : "";
    initialLanguage = "html";
    initialCode = buildDoc({ html, css, js });
    initialDoc = initialCode.trim() ? initialCode : null;
  }

  return (
    <Playground
      initialCode={initialCode}
      initialLanguage={lang}
      initialDoc={initialDoc}
      title={payload.title}
      onBack={() => navigate(from || "/")}
    />
  );
}
