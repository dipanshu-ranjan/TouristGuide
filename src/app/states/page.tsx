import { prisma } from "@/database/prisma";
import { StatesDirectoryClient } from "@/frontend/components/states/StatesDirectoryClient";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "All 28 States & 8 Union Territories",
  description:
    "Interactive 3D directory of all 28 Indian States and 8 Union Territories with official tourism portals, capitals, and deep regional guides.",
};

export default async function StatesDirectoryPage() {
  const states = await prisma.state.findMany({
    orderBy: { displayOrder: "asc" },
    select: {
      id: true,
      slug: true,
      name: true,
      code: true,
      type: true,
      region: true,
      capital: true,
      tagline: true,
      introduction: true,
      heroImage: true,
      latitude: true,
      longitude: true,
      verificationStatus: true,
      _count: {
        select: {
          attractions: true,
          cities: true,
          hotels: true,
        },
      },
    },
  });

  return <StatesDirectoryClient states={states} />;
}
