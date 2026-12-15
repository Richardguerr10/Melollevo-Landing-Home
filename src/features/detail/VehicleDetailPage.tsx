import { BidPanel } from "@/features/detail/bidding/BidPanel";
import { useFavoritesSync } from "@/features/landing/hooks/useFavorites";
import { Footer, WhatsappFab } from "@/features/landing/sections/Footer";
import { Header } from "@/features/landing/sections/Header";
import { useDocumentTitle } from "@/hooks/useDocumentTitle";
import { useRouteCode } from "@/lib/router";
import { LandingService } from "@/services/landing.service";
import type { VehicleDetail } from "@/types/landing";

import { DetailContainer, DetailSkeleton, LoadError, NotFound } from "./components/DetailParts";
import { DetailHeading } from "./components/DetailHeading";
import { Gallery } from "./components/Gallery";
import { ConditionsCard, DocumentsCard, SpecsCard } from "./components/InfoCards";
import { QuestionsCard } from "./components/Questions";
import { RelatedVehicles } from "./components/Related";
import { FirstTimeCard, VideoCard } from "./components/SidebarCards";
import { titleCase } from "./detail";
import { useDetail, useFollow, useShare, useTrackView } from "./hooks";

/** Detalle de vehículo v3.1 (/home/vehicles/<código>). */
export const VehicleDetailPage = () => {
  const code = useRouteCode();
  const { id, state, retry } = useDetail(code, LandingService.vehicle);
  useFavoritesSync();
  useDocumentTitle(
    state.status === "ready"
      ? `${titleCase(state.data.title)} | Me lo llevo`
      : state.status === "notfound"
        ? "Vehículo no disponible | Me lo llevo"
        : "Vehículo | Me lo llevo",
  );

  return (
    <>
      <Header />
      <main className="bg-bg-light">
        {state.status === "loading" && <DetailSkeleton />}
        {state.status === "notfound" && <NotFound what="vehicle" code={code} />}
        {state.status === "error" && <LoadError message={state.message} onRetry={retry} />}
        {state.status === "ready" && <VehicleView key={code} id={id} data={state.data} />}
      </main>
      <Footer />
      <WhatsappFab />
    </>
  );
};

const VehicleView = ({ id, data }: { id: number; data: VehicleDetail }) => {
  useTrackView("vehicle", data.code);
  const follow = useFollow("vehicle", data.code, id, { liked: data.liked_by_me, likes: data.likes });
  const { share, copied } = useShare(titleCase(data.title));
  const { auction } = data;

  return (
    <>
      <div className="px-5 pb-14 pt-6 md:px-[104px] md:pt-8">
        <DetailContainer className="flex flex-col gap-6">
          <DetailHeading
            section={{ label: "Vehículos", kind: "vehicle" }}
            current={titleCase(data.title)}
            auction={auction}
            partner={data.partner}
            title={data.title}
            follow={follow}
            views={data.views}
            comments={data.questions_count}
            onShare={share}
            copied={copied}
          />
          <Gallery photos={data.photos.map(p => p.url)} alt={titleCase(data.title)} />
          <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_380px] lg:items-start">
            <div className="flex min-w-0 flex-col gap-6">
              <SpecsCard specs={data.specs} description={data.description} />
              <DocumentsCard documents={data.documents} />
              <ConditionsCard auction={auction} basePrice={data.base_price} />
              <QuestionsCard target="vehicle" code={data.code} initialComments={data.questions_count} />
            </div>
            <aside className="flex flex-col gap-4 max-lg:order-first lg:sticky lg:top-24" aria-label="Puja">
              <BidPanel
                kind="vehicle"
                id={id}
                code={data.code}
                auction={auction}
                basePrice={data.base_price}
                title={data.title}
                liked={follow.liked}
                likes={follow.likes}
                views={data.views}
                onToggleLike={follow.toggle}
              />
              <VideoCard />
              <FirstTimeCard />
            </aside>
          </div>
        </DetailContainer>
      </div>
      <RelatedVehicles auction={auction} items={data.related} total={data.related_total} />
    </>
  );
};
