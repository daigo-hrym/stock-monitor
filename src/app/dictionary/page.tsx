import type { Metadata } from "next";
import { DictionaryBrowser } from "@/components/dictionary-browser";
import {
  badgeDictionary,
  scoreDictionary,
} from "@/domain/company-card-dictionary";

export const metadata: Metadata = {
  title: "Measures",
};

export default function DictionaryPage() {
  return (
    <div>
      <DictionaryBrowser
        scores={scoreDictionary}
        badges={badgeDictionary}
      />
    </div>
  );
}
