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

interface InsertedBusinessInfoInterface {
  id: string;
  key: string | null;
  value: string | null;
}

interface ExtractedBusinessInfoInterface {
  id: string;
  page_url: string | null;
  section: string | null;
  key: string | null;
  value: string | null;
}

interface BusinessInfoErrorsInterface {
  id: string;
  page_url: string | null;
  key: string | null;
  key1: string | null;
  key2: string | null;
  value: string | null;
  value1: string | null;
  value2: string | null;
  found_in: string | null;
  missing_in: string | null;
  url: string | null;
  url1: string | null;
  url2: string | null;
  text: string | null;
  page_title: string | null;
  error_type: string | null;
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
    const businessInfoTypes = searchParams.getAll("infoType");
    const getShopifyId = searchParams.get("getShopifyId") === "true";

    const fetchBroken = types.includes("broken");
    const fetchUnauthorized = types.includes("unauthorized");
    const fetchExternal = types.includes("external");
    const fetchBannedWord = wordsTypes.includes("banned");
    const fetchWarningWord = wordsTypes.includes("warning");
    const fetchInsertedBusienssInfo = businessInfoTypes.includes("inserted")
    const fetchExtractedBusinessInfo = businessInfoTypes.includes("extracted")
    const fetchBusinessInfoErrors = businessInfoTypes.includes("errors")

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
    const inserted_business_info_promises: Promise<InsertedBusinessInfoInterface[]>[] = [];
    const extracted_business_info_promises: Promise<ExtractedBusinessInfoInterface[]>[] = [];
    const business_info_errors_promises: Promise<BusinessInfoErrorsInterface[]>[] = [];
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

    if(fetchInsertedBusienssInfo){
      inserted_business_info_promises.push(
        prisma.businessInfo.findMany({
          where: { scanId },
        })
        .then((infos) => infos.map((info) => ({
          id: info.id,
          key: info.key,
          value: info.value,
        })))
      )
    }

    if(fetchExtractedBusinessInfo){
      extracted_business_info_promises.push(
        prisma.businessInfoExtracted.findMany({
          where: { scanId },
        })
        .then((infos) => infos.map((info) => ({
          id: info.id,
          key: info.key,
          value: info.value,
          page_url: info.page_url,
          section: info.section,
        })))
      )
    }

    if(fetchBusinessInfoErrors){
      business_info_errors_promises.push(
        prisma.businessInfoErrors.findMany({
          where: { scanId },
        })
        .then((infos) => infos.map((info) => ({
          id: info.id,
          key: info.key,
          key1: info.key1,
          key2: info.key2,
          value: info.value,
          value1: info.value1,
          value2: info.value2,
          found_in: info.found_in,
          missing_in: info.missing_in,
          url: info.url,
          url1: info.url1,
          url2: info.url2,
          text: info.text,
          page_url: info.page_url,
          page_title: info.page_title,
          error_type: info.error_type,
        })))
      )
    }

    let idddd: string | null | undefined = null;

    if (getShopifyId) {
      const newScan = await prisma.scan.findFirst({
        where: { id: scanId },
      });
      idddd = newScan?.shopifyId;
    }

    const [resultsList, bannedWordsList, warningWordsList, insertedBusinessInfoList, extractedBusinessInfoList, businessInfoErrorsList, totalCounts] =
      await Promise.all([
        Promise.all(links_promises),
        Promise.all(bannedWords_promises),
        Promise.all(warningWords_promises),
        Promise.all(inserted_business_info_promises),
        Promise.all(extracted_business_info_promises),
        Promise.all(business_info_errors_promises),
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

    const insertedBusinessInfoResults = insertedBusinessInfoList.flat()
    const extractedBusinessInfoResults = extractedBusinessInfoList.flat()
    const businessInfoErrorsResults = businessInfoErrorsList.flat()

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
      businessInfo: insertedBusinessInfoResults,
      extractedBusinessInfo: extractedBusinessInfoResults,
      businessInfoErrors: businessInfoErrorsResults,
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
