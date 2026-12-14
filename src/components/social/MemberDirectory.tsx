import { FollowButton } from "@/components/social/FollowButton";
import { PenPalActionButton } from "@/components/penpal/PenPalWidgets";
import { Avatar } from "@/components/ui/Avatar";
import type { DirectoryPerson } from "@/lib/social/directoryRepository";
import type { Relations } from "@/lib/penpal/penPalContactsRepository";

interface MemberDirectoryProps {
  readonly people: readonly DirectoryPerson[];
  readonly relations: Map<string, Relations>;
}

/** Every member, public and private, in one column so the buttons never overlap. */
export function MemberDirectory({ people, relations }: MemberDirectoryProps) {
  if (people.length === 0) {
    return <p className="text-sm text-white/55">No other members yet.</p>;
  }

  return (
    <ul className="flex flex-col gap-3">
      {people.map((person) => {
        const rel = relations.get(person.id);
        return (
          <li key={person.id} className="flex flex-col gap-3 rounded-2xl border border-white/10 bg-white/[0.04] p-4">
            <div className="flex min-w-0 items-center gap-3">
              <Avatar
                name={person.name}
                imageData={person.avatarData}
                gradient="from-[#c9f7e3] to-[#cfeaff]"
                className="h-10 w-10 text-sm"
              />
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold text-white">{person.name}</p>
                <p className="text-[11px] text-white/45">{person.isPrivate ? "Private account" : "Public account"}</p>
              </div>
            </div>
            <div className="flex flex-wrap gap-2">
              <FollowButton targetId={person.id} relation={rel?.follow ?? "none"} />
              <PenPalActionButton targetId={person.id} state={rel?.pen ?? "none"} />
            </div>
          </li>
        );
      })}
    </ul>
  );
}