import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";

interface LinkWithOccurrences {
  id: string;
  type: "broken" | "unauthorized" | "external";
  url: string;
  errorCode: string | null;
  createdAt: Date;
  occurrences: {
    pageTitle: string;
    pageUrl: string;
    createdAt: Date;
  }[];
}

interface BannedWordsInterface {
  id: string;
  url: string;
  title: string;
  resourceType: string;
  resourceId: string;
  productId: string | null;
  bannedWords: string[];
  createdAt: Date;
}

interface WarningWordsInterface {
  id: string;
  url: string;
  title: string;
  resourceType: string;
  resourceId: string;
  productId: string | null;
  warningWords: string[];
  createdAt: Date;
}

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ scanId: string; getShopifyId: string }> }
) {
  try {
    const { scanId } = await context.params;
    if (!scanId)
      return NextResponse.json({ error: "No scan ID" }, { status: 403 });

    const searchParams = req.nextUrl.searchParams;
    const limit = 50;
    const page = parseInt(searchParams.get("page") || "1");
    const types = searchParams.getAll("type");
    const wordsTypes = searchParams.getAll("wordsType");
    const getShopifyId = searchParams.get("getShopifyId") === "true";

    const fetchBroken = types.includes("broken");
    const fetchUnauthorized = types.includes("unauthorized");
    const fetchExternal = types.includes("external");
    const fetchBannedWord = wordsTypes.includes("banned");
    const fetchWarningWord = wordsTypes.includes("warning");

    // ✅ Return ALL 404 links (no pagination) — used for revalidation
    // if (all && fetchBroken && errorCode === "404") {
    //   const links = await prisma.brokenLink.findMany({
    //     where: { scanId, errorCode: "404" },
    //     include: { occurrences: true },
    //   });

    //   return NextResponse.json({
    //     links: links.map((link) => ({
    //       id: link.id,
    //       type: "broken",
    //       url: link.brokenUrl,
    //       errorCode: link.errorCode,
    //       createdAt: link.createdAt,
    //       occurrences: link.occurrences,
    //     })),
    //   });
    // }

    // Regular paginated fetch below
    const links_promises: Promise<LinkWithOccurrences[]>[] = [];
    const bannedWords_promises: Promise<BannedWordsInterface[]>[] = [];
    const warningWords_promises: Promise<WarningWordsInterface[]>[] = [];
    const totalCountPromises: Promise<number>[] = [];

    if (fetchBroken) {
      links_promises.push(
        prisma.brokenLink
          .findMany({
            where: { scanId, errorCode: "404" },
            orderBy: { createdAt: "desc" },
            include: { occurrences: true },
          })
          .then((links) =>
            links.map((link) => ({
              id: link.id,
              type: "broken",
              url: link.brokenUrl,
              errorCode: link.errorCode,
              createdAt: link.createdAt,
              occurrences: link.occurrences,
            }))
          )
      );
      totalCountPromises.push(
        prisma.brokenLink.count({
          where: { scanId, errorCode: "404" },
        })
      );
    }

    if (fetchUnauthorized) {
      links_promises.push(
        prisma.brokenLink
          .findMany({
            where: { scanId, NOT: { errorCode: "404" } },
            orderBy: { createdAt: "desc" },
            include: { occurrences: true },
          })
          .then((links) =>
            links.map((link) => ({
              id: link.id,
              type: "unauthorized",
              url: link.brokenUrl,
              errorCode: link.errorCode,
              createdAt: link.createdAt,
              occurrences: link.occurrences,
            }))
          )
      );
      totalCountPromises.push(
        prisma.brokenLink.count({
          where: { scanId, NOT: { errorCode: "404" } },
        })
      );
    }

    if (fetchExternal) {
      links_promises.push(
        prisma.externalLink
          .findMany({
            where: { scanId },
            orderBy: { createdAt: "desc" },
            include: { occurrences: true },
          })
          .then((links) =>
            links.map((link) => ({
              id: link.id,
              type: "external",
              url: link.externalUrl,
              errorCode: null,
              createdAt: link.createdAt,
              occurrences: link.occurrences,
            }))
          )
      );
      totalCountPromises.push(
        prisma.externalLink.count({
          where: { scanId },
        })
      );
    }

    if (fetchBannedWord) {
      bannedWords_promises.push(
        prisma.newBannedWord
          .findMany({
            where: { scanId },
            orderBy: { createdAt: "desc" },
          })
          .then((words) =>
            words.map((word) => ({
              id: word.id,
              //type: "bannedWord",
              url: word.url,
              title: word.title,
              resourceType: word.resourceType?.toString() || "",
              resourceId: word.resourceId?.toString() || "",
              productId: word.productId,
              //errorCode: null,
              createdAt: word.createdAt,
              bannedWords: word.bannedWords,
              //occurrences: link.occurrences,
            }))
          )
      );

      totalCountPromises.push(
        prisma.newBannedWord.count({
          where: { scanId },
        })
      );
    }

    if (fetchWarningWord) {
      warningWords_promises.push(
        prisma.newWarningWord
          .findMany({
            where: { scanId },
            orderBy: { createdAt: "desc" },
          })
          .then((words) =>
            words.map((word) => ({
              id: word.id,
              //type: "bannedWord",
              url: word.url,
              title: word.title,
              resourceType: word.resourceType?.toString() || "",
              resourceId: word.resourceId?.toString() || "",
              productId: word.productId,
              //errorCode: null,
              createdAt: word.createdAt,
              warningWords: word.warningWords,
              //occurrences: link.occurrences,
            }))
          )
      );
    }

    let idddd: string | null | undefined = null;

    if (getShopifyId) {
      const newScan = await prisma.scan.findFirst({
        where: { id: scanId },
      });
      idddd = newScan?.shopifyId;
    }

    const [resultsList, bannedWordsList, warningWordsList, totalCounts] =
      await Promise.all([
        Promise.all(links_promises),
        Promise.all(bannedWords_promises),
        Promise.all(warningWords_promises),
        Promise.all(totalCountPromises),
      ]);

    const allLinks = resultsList.flat();

    const sorted = allLinks.sort(
      (a, b) =>
        new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );

    const bannedWordsResults = bannedWordsList.flat();

    const bannedWordsSorted = bannedWordsResults.sort(
      (a, b) =>
        new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );

    const warningWordsResults = warningWordsList.flat();

    const warningWordsSorted = warningWordsResults.sort(
      (a, b) =>
        new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );

    //const paginated = sorted.slice((page - 1) * limit, page * limit);
    const total = totalCounts.reduce((acc, curr) => acc + curr, 0);

    const totalCategoryCounts = await Promise.all([
      prisma.brokenLink.count({
        where: { scanId, errorCode: "404" },
      }),
      prisma.brokenLink.count({
        where: {
          scanId,
          errorCode: {
            not: "404",
          },
        },
      }),
      prisma.externalLink.count({
        where: { scanId },
      }),
      prisma.newBannedWord.count({
        where: { scanId },
      }),
    ]);

    return NextResponse.json({
      links: sorted,
      shopifyId: idddd,
      bannedWords: bannedWordsSorted,
      warningWords: warningWordsSorted,
      total,
      stats: {
        broken: totalCategoryCounts[0],
        unauthorized: totalCategoryCounts[1],
        external: totalCategoryCounts[2],
        bannedWord: totalCategoryCounts[3],
      },
      page,
      limit,
    });
  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: "Internal error" }, { status: 500 });
  }
}
