package io.github.tomoxdesign.lany;

import android.content.ContentProvider;
import android.content.ContentValues;
import android.database.Cursor;
import android.database.MatrixCursor;
import android.net.Uri;
import android.os.ParcelFileDescriptor;
import android.provider.OpenableColumns;

import java.io.File;
import java.io.FileNotFoundException;

/** Půjčí obrázek ke sdílení aplikaci, kterou si hráč vybere, a staženou aktualizaci instalátoru Androidu. */
public class ShareProvider extends ContentProvider {
    static final String NAME = "lany.png", APK = "lany.apk";

    @Override
    public boolean onCreate() {
        return true;
    }

    private static boolean known(Uri uri) {
        return NAME.equals(uri.getLastPathSegment()) || APK.equals(uri.getLastPathSegment());
    }

    private File file(Uri uri) {
        return new File(getContext().getCacheDir(), APK.equals(uri.getLastPathSegment()) ? APK : NAME);
    }

    @Override
    public ParcelFileDescriptor openFile(Uri uri, String mode) throws FileNotFoundException {
        if (!known(uri) || !"r".equals(mode)) throw new FileNotFoundException();
        return ParcelFileDescriptor.open(file(uri), ParcelFileDescriptor.MODE_READ_ONLY);
    }

    @Override
    public String getType(Uri uri) {
        return APK.equals(uri.getLastPathSegment()) ? Updater.MIME : "image/png";
    }

    @Override
    public Cursor query(Uri uri, String[] projection, String selection, String[] args, String order) {
        String[] cols = projection != null ? projection : new String[]{OpenableColumns.DISPLAY_NAME, OpenableColumns.SIZE};
        Object[] row = new Object[cols.length];
        for (int i = 0; i < cols.length; i++) {
            if (OpenableColumns.DISPLAY_NAME.equals(cols[i])) row[i] = file(uri).getName();
            else if (OpenableColumns.SIZE.equals(cols[i])) row[i] = file(uri).length();
        }
        MatrixCursor cursor = new MatrixCursor(cols, 1);
        cursor.addRow(row);
        return cursor;
    }

    @Override
    public Uri insert(Uri uri, ContentValues values) {
        return null;
    }

    @Override
    public int delete(Uri uri, String selection, String[] args) {
        return 0;
    }

    @Override
    public int update(Uri uri, ContentValues values, String selection, String[] args) {
        return 0;
    }
}
