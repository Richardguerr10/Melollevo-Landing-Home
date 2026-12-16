import type { ReactNode } from "react";

import { findPartner } from "@/shared/lib/partners";
import { pageUrl } from "@/shared/lib/router";
import type { AuctionInfo } from "@/shared/api/types/landing";

import { titleCase } from "../detail";
import { Breadcrumb, Chip, PartnerChip, StatusChip, TitleBar } from "./DetailParts";

/** Migas, chips (estado, subasta, aliado) y título con "Seguir" / "Compartir". */
export const DetailHeading = ({
  section,
  current,
  auction,
  partner,
  extraChip,
  title,
  follow,
  views,
  comments,
  onShare,
  copied,
}: {
  section: { label: string; kind: "vehicle" | "lot" };
  current: string;
  auction: AuctionInfo;
  partner?: string | null;
  extraChip?: ReactNode;
  title: string;
  follow: { liked: boolean; likes: number; toggle: () => void };
  views: number;
  comments: number;
  onShare: () => void;
  copied: boolean;
}) => {
  const ally = partner ? (findPartner(partner) ?? { name: titleCase(partner), key: partner, logo: null, onDark: false }) : null;
  const sectionUrl = section.kind === "vehicle" ? pageUrl("auctions") : pageUrl("home", undefined, "catalog");
  return (
    <div className="flex flex-col gap-4">
      <Breadcrumb
        items={[
          { label: "Inicio", href: pageUrl("home"), internal: true },
          { label: section.label, href: sectionUrl, internal: true },
          { label: `Subasta #${auction.id}` },
          { label: current },
        ]}
      />
      <div className="flex flex-wrap items-center gap-2">
        <StatusChip auction={auction} />
        <Chip>Subasta #{auction.id}</Chip>
        {extraChip}
        {ally && <PartnerChip partner={ally} />}
      </div>
      <TitleBar
        title={title}
        liked={follow.liked}
        likes={follow.likes}
        views={views}
        comments={comments}
        onToggleLike={follow.toggle}
        onShare={onShare}
        copied={copied}
      />
    </div>
  );
};
