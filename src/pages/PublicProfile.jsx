import React from "react";
import { useParams } from "react-router-dom";
import ProfilePreview from "../components/ProfilePreview.jsx";

export default function PublicProfilePage() {
  const { nickname } = useParams();
  return <ProfilePreview nickname={nickname} />;
}
