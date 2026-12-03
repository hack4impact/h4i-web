import { redirect } from "next/navigation";
import { getMyMemberProfile } from "@/actions/members";
import { getMyAlumniProfile } from "@/actions/alumni";
import { ProfileForm } from "@/components/directory/ProfileForm";

export default async function NewProfilePage() {
  const [member, alumni] = await Promise.all([
    getMyMemberProfile(),
    getMyAlumniProfile(),
  ]);
  if (member || alumni) redirect("/members/me");
  return (
    <ProfileForm
      mode="create"
      kind="member"
      initial={{
        displayName: "",
        position: "",
        graduationYear: "",
        major: "",
        location: "",
        contactEmail: "",
        linkedInUrl: "",
        githubUrl: "",
        websiteUrl: "",
        instagramUrl: "",
        bio: "",
        skills: [],
        interests: [],
      }}
    />
  );
}
