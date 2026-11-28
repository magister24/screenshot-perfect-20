import { useState } from "react";
import { fireEvent, render, within } from "@testing-library/react";
import { expect, it } from "vitest";
import { ArticleAuthorFields, authorDrafts } from "@/components/ArticleAuthorFields";
import { getCorrespondingAuthor } from "@/lib/journal-domain";

it("menambahkan penulis dan memindahkan korespondensi tanpa mengubah urutan", () => {
  function Form() {
    const [authors, setAuthors] = useState(() =>
      authorDrafts([{ name: "Penulis lama", email: "lama@example.com", orcid: "0000" }]),
    );
    return <ArticleAuthorFields authors={authors} onChange={setAuthors} />;
  }

  const { getByRole, getAllByRole, getByLabelText, getAllByLabelText } = render(<Form />);
  fireEvent.click(getByRole("button", { name: "Tambah penulis" }));
  const options = getAllByRole("radio", { name: "Penulis korespondensi" });
  expect(options[0]).toBeChecked();
  fireEvent.click(options[1]!);
  expect(options[0]).not.toBeChecked();
  expect(options[1]).toBeChecked();
  expect(getByLabelText("Email korespondensi")).toBeRequired();
  expect(getAllByLabelText("Nama lengkap")[0]).toHaveValue("Penulis lama");

  fireEvent.click(getByRole("button", { name: "Hapus penulis 2" }));
  expect(within(getByRole("group", { name: "Penulis artikel" })).getByRole("radio")).toBeChecked();
});

it("memilih kontak korespondensi dan mempertahankan data penulis lama", () => {
  const authors = [
    { name: "Penulis pertama", email: "pertama@example.com", orcid: "0000" },
    { name: "Penulis kedua", email: "kedua@example.com", corresponding: true },
  ];
  expect(getCorrespondingAuthor(authors).email).toBe("kedua@example.com");
  expect(getCorrespondingAuthor([authors[0]!]).email).toBe("pertama@example.com");
  expect(authorDrafts(authors)[0]?.source?.["orcid"]).toBe("0000");
});
