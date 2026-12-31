# Where the app differs from the design on purpose

Every difference from `design/reference` that is not a bug gets a line here, with the reason.
Raising `maxDiffRatio` or changing a reference picture also needs a line.

On 29 December 2026 the owner chose a new look (see `README.md`), and every reference picture was taken anew. "The design" below means the screens the look was made from.

| Screen | Difference | Why |
|---|---|---|
| All | Messages like "Your picks were replaced" appear at the top | Not in the design; the bottom belongs to the buttons |
| All | Loading: a hanger that draws itself, everywhere, also in the place of a picture of clothes that is on its way. If it cannot be loaded, a grey hanger stays and does not move. In reserve: empty shapes of cards in the catalog and in liked, `?loading=skeleton` shows them. One common "could not load" state | Not in the design; the owner chose the hanger and wants the shapes kept |
| All | A tap on a picture of clothes, an outfit of the feed, a try-on result or a person's photo (their page, the try-on) opens it over the whole screen: Back, title, Share, zoom | Not in the design; the owner chose it from pictures (S3) |
| Feed | An outfit without a photo: a tap on an item opens its picture, the list opens from the bar below | A tap on a picture opens it everywhere |
| All | Back goes to the previous page; the design's fixed link is used after a direct entry | The try-on opens from several places |
| Chat, step 2 | "41 products" instead of "3,376 products, up to €80 together" | The real number; the stub does not keep to a budget |
| Feed | The number on Try-on is the number of clothes in the outfit on the screen | The design always shows 4, also for an outfit of two |
| Feed | A tap on the list of a low screen scrolls to the chosen item, the title stays | The design has no low screen |
| Filters | Ten colours instead of four, "Outerwear" and "Bottoms" instead of "Jackets" and "Trousers", also Dresses and Accessories | The catalog has these products, the owner chose the categories |
| Filters | The sheet button counts with the search text too | It must say how many products will be on the page |
| Catalog | "No products found" with a button that clears the search and the filters | Not in the design |
| Chat | If the stylist fails or the app was closed meanwhile: "Something went wrong" with "Try again" | Not in the design |
| Outfit from chat | An outfit without trousers goes through the options of its first item that has any | The design has only an outfit with trousers |
| Try-on result | On a low screen the picture is lower than 500 px | Otherwise the buttons at the bottom cover Before and After |
| Try-on result | "Change in chat" opens the conversation, "View items" the outfit in the catalog, or a list if the outfit is not from the chat | In the design both lead to the same page |
| Try-on result | "Other trousers" becomes "Other tops", "Other shoes" and so on for clothes without trousers | The design has only an outfit with trousers |
| Profile | Three tabs: "Liked" is new | The owner agreed to it, the design has nowhere to see liked outfits |
| Person | Temperature is a counter, three age groups | The owner asked for both |
| Person | "Remove" asks first, a missing name says "Enter a name." | Not in the design |
| Person, card | You and Alex of a first visit are the plain sign of a person, on the same grey as everybody without a photo (on the card: white). A real photo fills its place | The owner wants no drawn people, only a silhouette |
| Liked | The whole tab. An outfit with a photo in the feed shows the same photo here | Not in the design |
| My data | A message says "Everything is deleted" | Not in the design |
| Card | The whole photo on a white tile, not cut to the tile | The photo is cut out again when the card is restored, nothing may be lost |
| Card | Three to six people stand in smaller columns | The design has one card with two people |
| My data | After saving the button says "Card saved", after the share menu "Done", not "Saved to your photos" | A site cannot know where the picture went |
| My data | A line says how many of the oldest likes had no room on the card | A code has a limit, nothing may be lost in silence |
| Restore | "Style" for a person without a photo, and a line that everything on this phone will be replaced | Not in the design; the person must know before the tap |
| Person, Try-on | The upload button says "Reading the photo" while it is read, a new person cannot be saved then | Not in the design; the photo would be lost |
| All | Messages when a photo, a card or a deletion could not be saved | Not in the design; nothing may be lost in silence |
| Chat | "Open in catalog" under the latest outfit | Not in the design; the owner asked for it: before, only a try-on led to that page |
| Try-on, result | A drawn person is a grey shape of the body | The owner wants no drawn people, only a silhouette. The clothes need a body to lie on |
| Catalog | Cards without a white frame: picture, shop, name, price, then "Pick" and a square shop button | The owner asked for the shape of the first design in the new colours |
| Person, Try-on | After a photo is chosen, an editor opens over the whole screen: crop by the corners (any shape), Rotate, Flip, Reset, Cancel, Use photo. Its three icons are not in `design/source`, they are drawn in the same style | Not in the design; the owner asked for it and chose variant A of three pictures (30 Dec 2026) |
| Chat | The work is one row, then the outfits show at once: three in one card, with arrows, each as a short list of its clothes. No "See the outfit", no swap buttons on items | The owner found the chat too bulky |
| Person | Three age groups and a counter for the temperature stay, the newer screens have more groups and a list | The owner asked for both earlier |
| Person | A tap on a chosen button takes it back | The lists had "Not set", buttons have no place for it |
| Try-on | "Use another photo once" under "Change photo" | The design has only "Change photo"; the photo for one time was there before and must not get lost |
| Catalog | How many products a search found is only read out by a screen reader. The search box says "Search 2,345,123 products", a made-up number (the stub has 41) | The design does not show a number; the owner asked for it (31 Dec 2026) |
| Catalog | A white circle above the bar, with the arrow back turned up, scrolls back to the top. Shows after a screen of scrolling | Not in the design, and `design/source` has no arrow up; the owner asked for it and chose variant A of three pictures (31 Dec 2026) |
| Chat, Try-on result, Card, Restore | Only new colours and shapes | The owner's pictures do not show these screens |
| Card | The tag is bordeaux with white words and a real hole instead of grey | The owner chose it from five designs |
| All | The app icon keeps its colours | It is on people's Home Screens |
| All | Photos of real products with their own background instead of drawings | The owner asked for real products, with the photos as the shops give them |
| Try-on result | Photos of the clothes stand beside the person | There is no AI yet, and on the body the photos would hide the person |
| Chat | The example says "up to €850" | Real prices are higher than the drawn ones |
| Feed | Photos of people in the clothes, prices painted on them, instead of clothes laid out | The owner made these try-ons with an AI and asked for them |
| Feed | On a high screen a free strip above the photo; on some photos Try-on covers a part of the price at the bottom left | Wider, the photo would lose the prices at its sides; a painted price cannot move |
| Feed | No text box at the top, only the person menu | The owner asked to remove it; asking lives in the chat |
| Try-on result, In this outfit | "Share photo" and "Copy links" (row under the photo of the result, bottom of the sheet). The icons "share" and "copy" are not in `design/source`, they are drawn in the same style. `AppResult` and `AppFeedItems` were taken anew (31 Dec 2026) | The owner asked for them and chose the places from variants |
| Liked | A tap on an outfit opens the liked outfits one per screen, as in the feed, with a back arrow and the tab bar (`AppLiked`, new on 31 Dec 2026). It used to open the list of the clothes | The owner asked for it and chose it from two variants |
